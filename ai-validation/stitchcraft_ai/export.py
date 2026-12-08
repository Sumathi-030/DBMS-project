"""Adapters for the other members' parts.
 - to_round_records  -> rows for Member 3's `pattern_rounds` table
 - estimation_inputs -> numbers for Member 3's yarn/cost estimator
"""
from .schema import Pattern
from .render import render_row
from .validator import tally


def to_round_records(p: Pattern) -> list[dict]:
    return [{
        "round_number": r.number,
        "kind": r.kind,
        "instruction_text": render_row(r),
        "stitch_count": r.total_stitches,
        "steps": [s.model_dump(exclude_none=True) for s in r.steps],
    } for r in p.rows]


def estimation_inputs(p: Pattern) -> dict:
    """Total stitches worked = sum of stitches produced per row (validated patterns only)."""
    total = sum(tally(r.steps, foundation=r.kind == "foundation")[1] for r in p.rows)
    return {"total_stitches_worked": total, "round_count": len(p.rows),
            "hook_size_mm": p.hook_size_mm, "yarn_weight": p.yarn_weight,
            "project_type": p.project_type}
