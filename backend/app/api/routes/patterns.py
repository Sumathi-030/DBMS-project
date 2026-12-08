
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_user,
    get_owned_pattern,
    get_owned_project,
    rate_limit_generate,
)
from app.database import get_db
from app.models import Pattern, User, YarnType
from app.schemas.pattern import (
    EstimateOut,
    GenerateRequest,
    GenerateResponse,
    PatternOut,
    RoundOut,
    ValidationResult,
)
from app.services import ai_service, pattern_service
from app.services.validator import analyze_pattern

router = APIRouter(tags=["patterns"])


def pattern_to_out(pattern: Pattern) -> PatternOut:
    """Build the API response from database columns and the JSON snapshot."""

    meta = pattern.pattern_json or {}
    yarn = meta.get("yarn")
    estimate = meta.get("estimate") or {}

    # Get computed stitch counts from the actual pattern_rounds table.
    saved_rounds = {
        item.round_number: item.stitch_count
        for item in pattern.rounds
    }

    # Reconstruct all rounds from the complete JSON snapshot.
    rounds = [
        RoundOut(
            round_number=round_data["round_number"],
            instructions=round_data["instructions"],
            ops=round_data["ops"],
            expected_total=round_data["expected_total"],
            computed_total=saved_rounds.get(round_data["round_number"]),
        )
        for round_data in meta.get("rounds", [])
    ]

    return PatternOut(
        id=pattern.id,
        project_id=pattern.project_id,
        version=pattern.version,
        title=meta["title"],
        difficulty=meta["difficulty"],
        yarn_weight=meta["yarn_weight"],
        hook_size_mm=meta["hook_size_mm"],
        yarn_type_id=UUID(yarn["id"]) if yarn and yarn.get("id") else None,
        total_stitches=meta.get("total_stitches"),
        est_yards=estimate.get("yards_needed"),
        est_cost=estimate.get("total_cost"),
        is_valid=pattern.validation_status == "valid",
        created_at=pattern.created_at,
        rounds=rounds,
    )


def _estimate(pattern: Pattern, yarn: YarnType | None) -> EstimateOut:
    """Calculate an estimate using the saved pattern and selected yarn."""

    meta = pattern.pattern_json or {}
    total_stitches = meta.get("total_stitches", 0)

    try:
        data = pattern_service.estimate_for_pattern(
            total_stitches,
            meta["yarn_weight"],
            yarn,
        )
    except ValueError as exc:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            str(exc),
        )

    return EstimateOut(**data)


@router.post(
    "/projects/{project_id}/patterns/generate",
    response_model=GenerateResponse,
    status_code=status.HTTP_201_CREATED,
)
def generate_pattern(
    project_id: UUID,
    payload: GenerateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(rate_limit_generate),
):
    project = get_owned_project(db, project_id, user)

    # Yarn is selected for each generated pattern, not stored on projects.
    yarn = None

    if payload.yarn_type_id is not None:
        yarn = db.get(YarnType, payload.yarn_type_id)

        if yarn is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                "Yarn type not found",
            )

    draft, issues = ai_service.generate_pattern(payload.description)

    pattern = pattern_service.create_pattern(
        db,
        project,
        draft,
        yarn,
    )

    estimate_data = pattern.pattern_json.get("estimate")
    estimate_out = (
        EstimateOut(**estimate_data)
        if estimate_data
        else None
    )

    return GenerateResponse(
        pattern=pattern_to_out(pattern),
        issues=issues,
        estimate=estimate_out,
    )


@router.get(
    "/patterns/{pattern_id}",
    response_model=PatternOut,
)
def get_pattern(
    pattern_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    pattern = get_owned_pattern(db, pattern_id, user)
    return pattern_to_out(pattern)


@router.post(
    "/patterns/{pattern_id}/validate",
    response_model=ValidationResult,
)
def validate_pattern(
    pattern_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    pattern = get_owned_pattern(db, pattern_id, user)
    meta = dict(pattern.pattern_json or {})

    # Revalidate the original AI-generated stitch operations.
    report = analyze_pattern(
        [
            {
                "round_number": round_data["round_number"],
                "ops": round_data["ops"],
                "expected_total": round_data["expected_total"],
            }
            for round_data in meta.get("rounds", [])
        ]
    )

    total_stitches = sum(report["computed_totals"].values())

    # Store validation information in JSONB.
    meta["total_stitches"] = total_stitches
    meta["validation_issues"] = report["issues"]

    for round_data in meta.get("rounds", []):
        round_number = round_data["round_number"]
        round_data["computed_total"] = report["computed_totals"].get(
            round_number
        )

    pattern.pattern_json = meta
    pattern.validation_status = (
        "valid" if not report["issues"] else "invalid"
    )

    # Keep the pattern_rounds table synchronized.
    saved_rounds = {
        item.round_number: item
        for item in pattern.rounds
    }

    for round_number, computed_total in report["computed_totals"].items():
        if round_number in saved_rounds:
            saved_rounds[round_number].stitch_count = computed_total

    db.commit()
    db.refresh(pattern)

    return ValidationResult(
        valid=not report["issues"],
        issues=report["issues"],
        total_stitches=total_stitches,
    )


@router.get(
    "/patterns/{pattern_id}/estimate",
    response_model=EstimateOut,
)
def estimate_pattern(
    pattern_id: UUID,
    yarn_type_id: UUID | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    pattern = get_owned_pattern(db, pattern_id, user)

    yarn = None

    if yarn_type_id is not None:
        yarn = db.get(YarnType, yarn_type_id)

        if yarn is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                "Yarn type not found",
            )
    else:
        saved_yarn = (pattern.pattern_json or {}).get("yarn")

        if saved_yarn and saved_yarn.get("id"):
            yarn = db.get(
                YarnType,
                UUID(saved_yarn["id"]),
            )

    return _estimate(pattern, yarn)
