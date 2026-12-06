"""Stitch-count validator: plain Python rules, no AI, no database.

Works on Pydantic models, ORM rows or plain dicts, as long as each round has
round_number, ops (each with type and repeat) and expected_total.
"""

# stitch type -> (stitches produced, stitches consumed from the previous round)
RULES: dict[str, tuple[int, int]] = {
    "sc": (1, 1),
    "hdc": (1, 1),
    "dc": (1, 1),
    "inc": (2, 1),  # 2 stitches worked into 1
    "dec": (1, 2),  # 2 stitches worked together into 1
    "ch": (0, 0),
    "sl_st": (0, 0),
    "mr": (0, 0),  # magic ring: the stitches themselves are counted as sc
}


def _get(obj, key):
    return obj.get(key) if isinstance(obj, dict) else getattr(obj, key)


def _type_name(op) -> str:
    t = _get(op, "type")
    return str(getattr(t, "value", t))


def analyze_pattern(rounds) -> dict:
    """Return {"issues": [...], "computed_totals": {round_number: total}}."""
    issues: list[dict] = []
    totals: dict[int, int] = {}
    prev_total: int | None = None

    for r in sorted(rounds, key=lambda x: _get(x, "round_number")):
        n = _get(r, "round_number")
        produced = consumed = 0
        ops = _get(r, "ops") or []

        if not ops:
            issues.append({"round": n, "code": "empty_round", "message": "Round has no stitches."})

        for op in ops:
            name = _type_name(op)
            if name not in RULES:
                issues.append(
                    {"round": n, "code": "unknown_stitch", "message": f"Unknown stitch type '{name}'."}
                )
                continue
            made, used = RULES[name]
            repeat = _get(op, "repeat")
            produced += made * repeat
            consumed += used * repeat

        # Round 1 starts from a magic ring/chain, so there is nothing to consume.
        if prev_total is not None and consumed != prev_total:
            issues.append(
                {
                    "round": n,
                    "code": "consumption_mismatch",
                    "message": f"Round works into {consumed} stitches but round {n - 1} has {prev_total}.",
                }
            )

        claimed = _get(r, "expected_total")
        if produced != claimed:
            issues.append(
                {
                    "round": n,
                    "code": "total_mismatch",
                    "message": f"Pattern says {claimed} stitches but the stitches add up to {produced}.",
                    "stated": claimed,
                    "computed": produced,
                }
            )

        totals[n] = produced
        prev_total = produced

    return {"issues": issues, "computed_totals": totals}


def validate_pattern(rounds) -> list[dict]:
    return analyze_pattern(rounds)["issues"]
