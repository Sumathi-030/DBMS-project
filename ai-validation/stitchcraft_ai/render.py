"""Turn structured rows into human-readable text. Rendering from the
structure (not from LLM prose) guarantees text and counts always agree."""
from .schema import Pattern, Row, Step

NAMES = {"ch": "ch", "sl_st": "sl st", "sc": "sc", "hdc": "hdc", "dc": "dc",
         "tr": "tr", "inc": "inc", "dec": "dec"}


def render_steps(steps: list[Step]) -> str:
    parts = []
    for s in steps:
        if s.steps is not None:
            parts.append(f"({render_steps(s.steps)}) x {s.repeat}")
        else:
            parts.append(NAMES[s.stitch] if s.count == 1 else f"{s.count} {NAMES[s.stitch]}")
    return ", ".join(parts)


def render_row(row: Row) -> str:
    label = {"foundation": "Foundation", "round": "Rnd", "row": "Row"}[row.kind]
    ring = " in magic ring" if row.starts_in_ring else ""
    return f"{label} {row.number}: {render_steps(row.steps)}{ring} [{row.total_stitches}]"


def render_pattern(p: Pattern) -> str:
    return "\n".join(render_row(r) for r in p.rows)
