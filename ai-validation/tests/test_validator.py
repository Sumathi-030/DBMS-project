import pytest
from stitchcraft_ai.validator import validate_pattern, tally
from stitchcraft_ai.schema import Pattern, Step
from .helpers import good_dict, good_pattern

def codes(d):
    return [i.code for i in validate_pattern(Pattern.model_validate(d)).errors]

def test_valid_pattern_passes():
    rep = validate_pattern(good_pattern())
    assert rep.ok and not rep.warnings
    assert rep.computed_totals == {1: 6, 2: 12, 3: 18, 4: 18, 5: 12, 6: 6}

def test_tally_basic_stitches():
    steps = [Step(stitch="sc", count=3), Step(stitch="inc"), Step(stitch="dec")]
    assert tally(steps) == (3 + 1 + 2, 3 + 2 + 1)

def test_tally_nested_repeat():
    inner = Step(repeat=4, steps=[Step(stitch="sc", count=2), Step(stitch="inc")])
    assert tally([inner]) == (12, 16)

def test_foundation_chain_counts():
    assert tally([Step(stitch="ch", count=10)], foundation=True) == (0, 10)
    assert tally([Step(stitch="ch", count=2)], foundation=False) == (0, 0)

def test_produced_mismatch():
    d = good_dict(); d["rows"][1]["total_stitches"] = 11
    assert "PRODUCED_MISMATCH" in codes(d)

def test_consumed_mismatch():
    d = good_dict(); d["rows"][3]["steps"] = [{"stitch": "sc", "count": 17}]
    d["rows"][3]["total_stitches"] = 17
    c = codes(d)
    assert "CONSUMED_MISMATCH" in c       # row 4 uses 17 but previous had 18
    assert "PRODUCED_MISMATCH" not in c   # claim 17 matches the steps

def test_error_does_not_cascade():
    d = good_dict(); d["rows"][1]["total_stitches"] = 99   # wrong claim only
    errs = validate_pattern(Pattern.model_validate(d)).errors
    assert [e.row for e in errs] == [2]    # row 3 uses computed 12, so still fine

def test_row_number_gap():
    d = good_dict(); d["rows"][2]["number"] = 5
    assert "ROW_NUMBER" in codes(d)

def test_no_base():
    d = good_dict(); d["rows"][0]["starts_in_ring"] = False
    assert "NO_BASE" in codes(d)

def test_foundation_flat_pattern_valid():
    d = good_dict(); d["project_type"] = "flat"
    d["rows"] = [
        {"number": 1, "kind": "foundation", "steps": [{"stitch": "ch", "count": 11}], "total_stitches": 11},
        {"number": 2, "kind": "row", "steps": [{"stitch": "ch"}, {"stitch": "sc", "count": 11}], "total_stitches": 11},
        {"number": 3, "kind": "row", "steps": [{"stitch": "ch"}, {"stitch": "sc", "count": 11}], "total_stitches": 11},
    ]
    assert validate_pattern(Pattern.model_validate(d)).ok

def test_foundation_not_first_and_only_chain():
    d = good_dict(); d["rows"][2]["kind"] = "foundation"
    assert "FOUNDATION_NOT_FIRST" in codes(d)
    d = good_dict(); d["rows"][0]["kind"] = "foundation"
    assert "FOUNDATION_ONLY_CHAIN" in codes(d)

def test_warnings():
    d = good_dict(); d["hook_size_mm"] = 40
    d["rows"] = d["rows"][:4]        # amigurumi left open at 18 stitches
    rep = validate_pattern(Pattern.model_validate(d))
    assert rep.ok
    assert {w.code for w in rep.warnings} == {"HOOK_SIZE_RANGE", "OPEN_END"}

def test_suggestion_tells_correct_number():
    d = good_dict(); d["rows"][2]["total_stitches"] = 20
    issue = validate_pattern(Pattern.model_validate(d)).errors[0]
    assert "18" in issue.suggestion
