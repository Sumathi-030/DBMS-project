import json
from check_pasted import check_text, parse_name
from pathlib import Path
from .helpers import good_dict

def test_pass_with_fences():
    assert check_text("```json\n" + json.dumps(good_dict()) + "\n```")["status"] == "pass"

def test_count_error_has_suggestion():
    d = good_dict(); d["rows"][2]["total_stitches"] = 17
    r = check_text(json.dumps(d))
    assert r["status"] == "count_errors" and "18" in r["problems"][0]

def test_bad_json_and_schema():
    assert check_text("sorry, can't")["status"] == "bad_json"
    d = good_dict(); d["rows"][0]["steps"][0]["stitch"] = "puff"
    assert check_text(json.dumps(d))["status"] == "schema_error"

def test_parse_name():
    assert parse_name(Path("01.json")) == ("01", 1)
    assert parse_name(Path("02_3.txt")) == ("02", 3)
    assert parse_name(Path("notes.txt")) == (None, None)
