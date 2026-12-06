from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import Pattern, PatternRound, Project, YarnType
from app.schemas.pattern import PatternDraft
from app.services.estimator import estimate
from app.services.validator import analyze_pattern

settings = get_settings()


def estimate_for_pattern(total_stitches: int, yarn_weight: str, yarn: YarnType | None) -> dict:
    """Uses the yarn row (weight, yards per skein, price) when there is one."""
    return estimate(
        total_stitches,
        yarn.weight if yarn else yarn_weight,
        yarn.yards_per_skein if yarn else None,
        float(yarn.price) if yarn else None,
        settings.waste_buffer,
    )


def create_pattern(db: Session, project: Project, draft: PatternDraft, yarn: YarnType | None) -> Pattern:
    totals = analyze_pattern(draft.rounds)["computed_totals"]
    total_stitches = sum(totals.values())

    try:
        est = estimate_for_pattern(total_stitches, draft.yarn_weight, yarn)
    except ValueError:  # unknown yarn weight: save the pattern without an estimate
        est = {"yards_needed": None, "total_cost": None}

    last_version = db.scalar(select(func.max(Pattern.version)).where(Pattern.project_id == project.id))
    pattern = Pattern(
        project_id=project.id,
        yarn_type_id=yarn.id if yarn else None,
        version=(last_version or 0) + 1,
        pattern_json=draft.model_dump(mode="json"),
        total_stitches=total_stitches,
        est_yards=est["yards_needed"],
        est_cost=est["total_cost"],
    )
    pattern.rounds = [
        PatternRound(
            round_number=r.round_number,
            instructions=r.instructions,
            ops=[op.model_dump(mode="json") for op in r.ops],
            expected_total=r.expected_total,
            computed_total=totals[r.round_number],
        )
        for r in draft.rounds
    ]
    db.add(pattern)
    db.commit()
    db.refresh(pattern)
    return pattern
