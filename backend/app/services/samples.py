"""A known-good pattern (little ball). Used by the mock AI provider and by tests."""

def _r(n, text, ops, total):
    return {
        "round_number": n,
        "instructions": text,
        "ops": [{"type": t, "repeat": c} for t, c in ops],
        "expected_total": total,
    }


SAMPLE_PATTERN = {
    "title": "Little Ball",
    "difficulty": "beginner",
    "yarn_weight": "worsted",
    "hook_size_mm": 3.5,
    "rounds": [
        _r(1, "6 sc in a magic ring (6)", [("mr", 1), ("sc", 6)], 6),
        _r(2, "inc in each st around (12)", [("inc", 6)], 12),
        _r(3, "(sc, inc) x 6 (18)", [("sc", 6), ("inc", 6)], 18),
        _r(4, "(2 sc, inc) x 6 (24)", [("sc", 12), ("inc", 6)], 24),
        _r(5, "sc in each st around (24)", [("sc", 24)], 24),
        _r(6, "sc in each st around (24)", [("sc", 24)], 24),
        _r(7, "(2 sc, dec) x 6 (18)", [("sc", 12), ("dec", 6)], 18),
        _r(8, "(sc, dec) x 6 (12)", [("sc", 6), ("dec", 6)], 12),
        _r(9, "dec x 6 (6). Stuff, close and weave in end", [("dec", 6)], 6),
    ],
}
