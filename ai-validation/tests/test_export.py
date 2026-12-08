from stitchcraft_ai.export import to_round_records, estimation_inputs
from .helpers import good_pattern

def test_round_records_match_pattern_rounds_table():
    recs = to_round_records(good_pattern())
    assert [r["round_number"] for r in recs] == [1, 2, 3, 4, 5, 6]
    assert recs[2]["instruction_text"] == "Rnd 3: (sc, inc) x 6 [18]"
    assert recs[2]["stitch_count"] == 18
    assert recs[0]["steps"][0] == {"stitch": "sc", "count": 6, "repeat": 1}

def test_estimation_inputs():
    e = estimation_inputs(good_pattern())
    assert e["total_stitches_worked"] == 6 + 12 + 18 + 18 + 12 + 6
    assert e["round_count"] == 6 and e["hook_size_mm"] == 3.5
