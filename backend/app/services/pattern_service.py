
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import Pattern, PatternRound, Project, YarnType
from app.schemas.pattern import PatternDraft
from app.services.estimator import estimate
from app.services.validator import analyze_pattern

settings = get_settings()


def estimate_for_pattern(
    total_stitches: int,
    yarn_weight: str,
    yarn: YarnType | None,
) -> dict:
    """Estimate yarn usage using the selected yarn row when available."""

    return estimate(
        total_stitches=total_stitches,
        yarn_weight=yarn.yarn_weight if yarn else yarn_weight,
        yards_per_skein=yarn.yards_per_skein if yarn else None,
        price_per_skein=float(yarn.price_per_skein) if yarn else None,
        waste_buffer=settings.waste_buffer,
    )


def create_pattern(
    db: Session,
    project: Project,
    draft: PatternDraft,
    yarn: YarnType | None,
) -> Pattern:
    """Save a complete generated pattern using the existing Supabase schema."""

    draft_data = draft.model_dump(mode="json")

    validation = analyze_pattern(draft.rounds)
    totals = validation["computed_totals"]
    total_stitches = sum(totals.values())

    try:
        estimate_data = estimate_for_pattern(
            total_stitches,
            draft.yarn_weight,
            yarn,
        )
    except ValueError:
        estimate_data = {
            "total_stitches": total_stitches,
            "yarn_weight": draft.yarn_weight,
            "yards_needed": None,
            "skeins_needed": None,
            "total_cost": None,
            "waste_buffer": settings.waste_buffer,
        }

    # Preserve yarn selection and estimation data in JSONB.
    draft_data["yarn"] = (
        {
            "id": str(yarn.id),
            "name": yarn.yarn_name,
            "weight": yarn.yarn_weight,
            "yards_per_skein": float(yarn.yards_per_skein),
            "price_per_skein": float(yarn.price_per_skein),
        }
        if yarn
        else None
    )

    draft_data["estimate"] = estimate_data
    draft_data["total_stitches"] = total_stitches

    last_version = db.scalar(
        select(func.max(Pattern.version)).where(
            Pattern.project_id == project.id
        )
    )

    pattern = Pattern(
        project_id=project.id,
        version=(last_version or 0) + 1,
        pattern_name=draft.title,
        description=project.description,
        pattern_json=draft_data,
        validation_status="pending",
    )

    db.add(pattern)
    db.flush()

    # Only use columns that exist in pattern_rounds.
    pattern.rounds = [
        PatternRound(
            round_number=round_draft.round_number,
            instruction=round_draft.instructions,
            stitch_count=totals[round_draft.round_number],
        )
        for round_draft in draft.rounds
    ]

    db.commit()
    db.refresh(pattern)

    return pattern
