from app.services.samples import SAMPLE_PATTERN
from app.services.validator import analyze_pattern, validate_pattern


def rounds():
    # deep copy so each test can edit freely
    import copy
    return copy.deepcopy(SAMPLE_PATTERN["rounds"])


def test_good_pattern_has_no_issues():
    assert validate_pattern(rounds()) == []


def test_computed_totals():
    totals = analyze_pattern(rounds())["computed_totals"]
    assert [totals[i] for i in range(1, 10)] == [6, 12, 18, 24, 24, 24, 18, 12, 6]


def test_wrong_claimed_total_is_flagged():
    r = rounds()
    r[1]["expected_total"] = 13
    issues = validate_pattern(r)
    assert [(i["round"], i["code"]) for i in issues] == [(2, "total_mismatch")]


def test_round_not_matching_previous_round_is_flagged():
    r = rounds()
    # round 3 claims to increase 6 times with no plain sc, but round 2 had 12 stitches
    r[2]["ops"] = [{"type": "inc", "repeat": 6}]
    r[2]["expected_total"] = 12
    codes = {i["code"] for i in validate_pattern(r) if i["round"] == 3}
    assert "consumption_mismatch" in codes


def test_unknown_stitch_is_flagged():
    r = rounds()
    r[3]["ops"].append({"type": "puff", "repeat": 1})
    assert any(i["code"] == "unknown_stitch" and i["round"] == 4 for i in validate_pattern(r))


def test_empty_round_is_flagged():
    r = rounds()
    r[4]["ops"] = []
    assert any(i["code"] == "empty_round" and i["round"] == 5 for i in validate_pattern(r))
