from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_owned_pattern, get_owned_project, rate_limit_generate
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


def pattern_to_out(p: Pattern) -> PatternOut:
    meta = p.pattern_json  # title, difficulty, yarn_weight, hook_size_mm come from the snapshot
    return PatternOut(
        id=p.id,
        project_id=p.project_id,
        version=p.version,
        title=meta["title"],
        difficulty=meta["difficulty"],
        yarn_weight=meta["yarn_weight"],
        hook_size_mm=meta["hook_size_mm"],
        yarn_type_id=p.yarn_type_id,
        total_stitches=p.total_stitches,
        est_yards=float(p.est_yards) if p.est_yards is not None else None,
        est_cost=float(p.est_cost) if p.est_cost is not None else None,
        is_valid=p.is_valid,
        created_at=p.created_at,
        rounds=[RoundOut.model_validate(r) for r in p.rounds],
    )


def _estimate(p: Pattern, yarn: YarnType | None) -> EstimateOut:
    try:
        data = pattern_service.estimate_for_pattern(p.total_stitches or 0, p.pattern_json["yarn_weight"], yarn)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    return EstimateOut(**data)


@router.post(
    "/projects/{project_id}/patterns/generate",
    response_model=GenerateResponse,
    status_code=status.HTTP_201_CREATED,
)
def generate_pattern(
    project_id: int,
    payload: GenerateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(rate_limit_generate),
):
    project = get_owned_project(db, project_id, user)
    yarn = None
    yarn_id = payload.yarn_type_id if payload.yarn_type_id is not None else project.yarn_type_id
    if yarn_id is not None:
        yarn = db.get(YarnType, yarn_id)
        if yarn is None and payload.yarn_type_id is not None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Yarn type not found")

    draft, issues = ai_service.generate_pattern(payload.description)  # AIServiceError -> 502 (see main.py)
    pattern = pattern_service.create_pattern(db, project, draft, yarn)
    try:
        est = _estimate(pattern, yarn)
    except HTTPException:
        est = None
    return GenerateResponse(pattern=pattern_to_out(pattern), issues=issues, estimate=est)


@router.get("/patterns/{pattern_id}", response_model=PatternOut)
def get_pattern(pattern_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return pattern_to_out(get_owned_pattern(db, pattern_id, user))


@router.post("/patterns/{pattern_id}/validate", response_model=ValidationResult)
def validate_pattern(pattern_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    pattern = get_owned_pattern(db, pattern_id, user)
    report = analyze_pattern(pattern.rounds)
    for r in pattern.rounds:  # keep computed_total in sync with the canonical rounds
        r.computed_total = report["computed_totals"][r.round_number]
    pattern.total_stitches = sum(report["computed_totals"].values())
    db.commit()
    return ValidationResult(
        valid=not report["issues"], issues=report["issues"], total_stitches=pattern.total_stitches
    )


@router.get("/patterns/{pattern_id}/estimate", response_model=EstimateOut)
def estimate_pattern(
    pattern_id: int,
    yarn_type_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    pattern = get_owned_pattern(db, pattern_id, user)
    yarn_id = yarn_type_id
    if yarn_id is None:
        yarn_id = pattern.project.yarn_type_id or pattern.yarn_type_id
    yarn = db.get(YarnType, yarn_id) if yarn_id is not None else None
    if yarn_type_id is not None and yarn is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Yarn type not found")
    return _estimate(pattern, yarn)
