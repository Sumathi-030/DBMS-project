"""Rule-based stitch-count validator (no AI involved - deterministic).

Model: every stitch CONSUMES n stitches of the previous row and PRODUCES m.
    sc/hdc/dc/tr/sl_st : 1 -> 1      inc : 1 -> 2      dec : 2 -> 1
    ch : 0 -> 0 (turning chain, not counted) ; in a foundation row 0 -> 1
Rules checked per row:
  * consumed == stitches produced by previous row
  * produced == row.total_stitches (what the pattern claims)
  * row numbers are 1..N, foundation only first, first row has a base
Known limitation: chain-spaces / lace / skipped stitches are not modelled.
"""
from __future__ import annotations
from dataclasses import dataclass, field
from .schema import Pattern, Step

STITCHES = {  # name: (consumed, produced)
    "ch": (0, 0), "sl_st": (1, 1), "sc": (1, 1), "hdc": (1, 1),
    "dc": (1, 1), "tr": (1, 1), "inc": (1, 2), "dec": (2, 1),
}


@dataclass
class Issue:
    severity: str          # "error" | "warning"
    code: str
    row: int | None
    message: str
    suggestion: str = ""

    def __str__(self):
        where = f"Row {self.row}: " if self.row else ""
        return f"[{self.severity.upper()} {self.code}] {where}{self.message}"


@dataclass
class ValidationReport:
    issues: list[Issue] = field(default_factory=list)
    computed_totals: dict[int, int] = field(default_factory=dict)

    @property
    def errors(self): return [i for i in self.issues if i.severity == "error"]
    @property
    def warnings(self): return [i for i in self.issues if i.severity == "warning"]
    @property
    def ok(self): return not self.errors

    def to_dict(self):
        return {"ok": self.ok, "computed_totals": self.computed_totals,
                "issues": [i.__dict__ for i in self.issues]}


def tally(steps: list[Step], foundation: bool = False) -> tuple[int, int]:
    """Return (stitches consumed, stitches produced) for a list of steps."""
    consumed = produced = 0
    for s in steps:
        if s.steps is not None:
            c, p = tally(s.steps, foundation)
            consumed += c * s.repeat
            produced += p * s.repeat
        else:
            c, p = STITCHES[s.stitch]
            if s.stitch == "ch" and foundation:
                p = 1
            consumed += c * s.count
            produced += p * s.count
    return consumed, produced


def validate_pattern(pattern: Pattern) -> ValidationReport:
    rep = ValidationReport()
    add = lambda sev, code, row, msg, sug="": rep.issues.append(Issue(sev, code, row, msg, sug))
    prev: int | None = None   # computed output of previous row (avoids error cascades)

    if not 1.5 <= pattern.hook_size_mm <= 15:
        add("warning", "HOOK_SIZE_RANGE", None,
            f"hook size {pattern.hook_size_mm} mm is outside the usual 1.5-15 mm range")

    for idx, row in enumerate(pattern.rows):
        n = row.number
        if n != idx + 1:
            add("error", "ROW_NUMBER", n, f"expected row number {idx + 1}, got {n}",
                f"renumber this row as {idx + 1}")
        is_found = row.kind == "foundation"
        if is_found and idx != 0:
            add("error", "FOUNDATION_NOT_FIRST", n, "foundation chain must be the first row")
        consumed, produced = tally(row.steps, foundation=is_found)

        if produced == 0 and not is_found:
            add("error", "EMPTY_ROW", n, "row produces no stitches")
        if is_found and consumed > 0:
            add("error", "FOUNDATION_ONLY_CHAIN", n, "a foundation row may only contain chains")

        if prev is None and not is_found:
            if not row.starts_in_ring and consumed > 0:
                add("error", "NO_BASE", n,
                    "first row works into stitches but there is no foundation chain or magic ring",
                    "add a foundation chain row, or set starts_in_ring=true")
        elif prev is not None and consumed != prev:
            add("error", "CONSUMED_MISMATCH", n,
                f"row works into {consumed} stitches but previous row has {prev}",
                f"adjust the steps so they consume exactly {prev} stitches")

        if produced != row.total_stitches:
            add("error", "PRODUCED_MISMATCH", n,
                f"steps produce {produced} stitches but row claims {row.total_stitches}",
                f"set total_stitches to {produced}, or fix the steps")
        rep.computed_totals[n] = produced
        prev = produced

    last = pattern.rows[-1]
    if pattern.project_type == "amigurumi" and rep.computed_totals.get(last.number, 0) > 12:
        add("warning", "OPEN_END", last.number,
            "amigurumi ends with a large opening; add decrease rounds to close it")
    return rep
