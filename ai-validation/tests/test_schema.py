import pytest
from pydantic import ValidationError
from stitchcraft_ai.schema import Pattern, Step
from stitchcraft_ai.render import render_pattern, render_row
from stitchcraft_ai.prompts import SYSTEM_PROMPT
from .helpers import good_dict, good_pattern

def test_unknown_stitch_rejected():
    with pytest.raises(ValidationError):
        Step(stitch="puff")

def test_step_needs_stitch_or_group():
    with pytest.raises(ValidationError): Step()
    with pytest.raises(ValidationError): Step(stitch="sc", steps=[Step(stitch="sc")])
    with pytest.raises(ValidationError): Step(stitch="sc", repeat=3)

def test_missing_required_fields():
    d = good_dict(); del d["difficulty"]
    with pytest.raises(ValidationError): Pattern.model_validate(d)

def test_empty_rows_rejected():
    d = good_dict(); d["rows"] = []
    with pytest.raises(ValidationError): Pattern.model_validate(d)

def test_negative_count_rejected():
    with pytest.raises(ValidationError): Step(stitch="sc", count=0)

def test_json_schema_exported_and_in_prompt():
    schema = Pattern.model_json_schema()
    assert "rows" in schema["properties"]
    assert '"rows"' in SYSTEM_PROMPT

def test_render():
    p = good_pattern()
    assert render_row(p.rows[0]) == "Rnd 1: 6 sc in magic ring [6]"
    assert render_row(p.rows[2]) == "Rnd 3: (sc, inc) x 6 [18]"
    assert len(render_pattern(p).splitlines()) == 6
