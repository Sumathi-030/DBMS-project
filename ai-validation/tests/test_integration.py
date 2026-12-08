"""Integration: prompt -> (fake) LLM -> JSON parse -> schema -> validator -> repair loop."""
import json
from stitchcraft_ai import generate_pattern
from .helpers import good_dict

class FakeLLM:
    def __init__(self, outputs): self.outputs, self.calls = list(outputs), []
    def complete(self, system, messages):
        self.calls.append((system, messages))
        return self.outputs.pop(0) if len(self.outputs) > 1 else self.outputs[0]

def bad_count():
    d = good_dict(); d["rows"][2]["total_stitches"] = 17
    return json.dumps(d)

def test_first_try_success():
    llm = FakeLLM([json.dumps(good_dict())])
    r = generate_pattern(llm, "a small ball")
    assert r.success and r.attempts == 1 and r.report.ok

def test_markdown_fenced_json_is_accepted():
    llm = FakeLLM(["Sure!\n```json\n" + json.dumps(good_dict()) + "\n```"])
    assert generate_pattern(llm, "ball").success

def test_repair_loop_fixes_stitch_count():
    llm = FakeLLM([bad_count(), json.dumps(good_dict())])
    r = generate_pattern(llm, "ball")
    assert r.success and r.attempts == 2
    feedback = llm.calls[1][1][-1]["content"]          # 2nd call got validator feedback
    assert "PRODUCED_MISMATCH" in feedback and "18" in feedback

def test_repair_loop_recovers_from_garbage_then_schema_error():
    broken = good_dict(); broken["rows"][0]["steps"][0]["stitch"] = "puff"
    llm = FakeLLM(["not json at all", json.dumps(broken), json.dumps(good_dict())])
    r = generate_pattern(llm, "ball")
    assert r.success and r.attempts == 3

def test_gives_up_after_max_attempts_and_reports_errors():
    llm = FakeLLM([bad_count()])
    r = generate_pattern(llm, "ball", max_attempts=3)
    assert not r.success and r.attempts == 3
    assert r.report and not r.report.ok and r.last_problems

def test_non_crochet_request_refused():
    llm = FakeLLM(['{"error": "not_crochet"}'])
    r = generate_pattern(llm, "how do I bake bread")
    assert not r.success and r.attempts == 1 and "not_crochet" in r.last_problems[0]

def test_image_notes_reach_prompt():
    llm = FakeLLM([json.dumps(good_dict())])
    generate_pattern(llm, "ball", image_notes="red striped sphere")
    assert "red striped sphere" in llm.calls[0][1][0]["content"]
