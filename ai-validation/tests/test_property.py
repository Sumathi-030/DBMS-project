"""Randomised check: generated-valid patterns always pass; any corrupted count is caught."""
import random
from stitchcraft_ai.schema import Pattern
from stitchcraft_ai.validator import validate_pattern

def random_pattern(seed):
    rnd = random.Random(seed)
    n = rnd.randint(3, 8)
    rows = [{"number": 1, "kind": "round", "starts_in_ring": True,
             "steps": [{"stitch": "sc", "count": n}], "total_stitches": n}]
    prev = n
    for num in range(2, rnd.randint(4, 12)):
        if rnd.random() < 0.5:                       # increase round
            m = rnd.randint(0, prev)
            steps = [{"stitch": "inc", "count": m}] if m else []
            if prev - m: steps.append({"stitch": "sc", "count": prev - m})
            new = prev + m
        else:                                        # decrease round
            m = rnd.randint(0, prev // 2)
            steps = [{"stitch": "dec", "count": m}] if m else []
            if prev - 2 * m: steps.append({"stitch": "sc", "count": prev - 2 * m})
            new = prev - m
        if new == 0: break
        rows.append({"number": num, "kind": "round", "steps": steps, "total_stitches": new})
        prev = new
    return {"title": "rand", "difficulty": "easy", "project_type": "flat",
            "hook_size_mm": 4, "rows": rows}

def test_random_valid_patterns_pass():
    for seed in range(300):
        assert validate_pattern(Pattern.model_validate(random_pattern(seed))).ok, seed

def test_random_corruption_is_always_caught():
    for seed in range(300):
        d = random_pattern(seed)
        d["rows"][random.Random(seed).randrange(len(d["rows"]))]["total_stitches"] += 1
        assert not validate_pattern(Pattern.model_validate(d)).ok, seed
