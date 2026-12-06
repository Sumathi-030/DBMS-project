import copy
import json

from app.services import ai_service
from app.services.samples import SAMPLE_PATTERN


class Scripted:
    """Fake LLM that replays canned replies."""
    def __init__(self, replies):
        self.replies, self.calls = list(replies), 0

    def complete(self, system, messages):
        self.calls += 1
        return self.replies.pop(0)


def bad_pattern():
    p = copy.deepcopy(SAMPLE_PATTERN)
    p["rounds"][1]["expected_total"] = 99
    return json.dumps(p)


def test_retries_until_valid(monkeypatch):
    fake = Scripted([bad_pattern(), "```json\n" + json.dumps(SAMPLE_PATTERN) + "\n```"])
    monkeypatch.setattr(ai_service, "get_provider", lambda: fake)
    draft, issues = ai_service.generate_pattern("ball")
    assert issues == [] and fake.calls == 2 and draft.title == "Little Ball"


def test_returns_warnings_when_retries_run_out(monkeypatch):
    fake = Scripted([bad_pattern()] * 3)
    monkeypatch.setattr(ai_service, "get_provider", lambda: fake)
    draft, issues = ai_service.generate_pattern("ball")
    assert issues and fake.calls == 3


def test_garbage_output_raises(monkeypatch):
    import pytest
    monkeypatch.setattr(ai_service, "get_provider", lambda: Scripted(["not json"] * 3))
    with pytest.raises(ai_service.AIServiceError):
        ai_service.generate_pattern("ball")
