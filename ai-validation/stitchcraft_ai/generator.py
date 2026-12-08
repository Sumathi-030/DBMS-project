"""Generate -> parse -> schema check -> stitch-count validate -> repair loop."""
from __future__ import annotations
import json, re
from dataclasses import dataclass, field
from typing import Protocol
from pydantic import ValidationError
from .schema import Pattern
from .validator import validate_pattern, ValidationReport
from .prompts import SYSTEM_PROMPT, build_messages, repair_message


class LLMClient(Protocol):
    def complete(self, system: str, messages: list[dict]) -> str: ...


class AnthropicClient:
    """Thin adapter for the real API (needs `pip install anthropic` + ANTHROPIC_API_KEY)."""
    def __init__(self, model: str = "claude-sonnet-5-5", max_tokens: int = 4000):
        import anthropic
        self._c, self.model, self.max_tokens = anthropic.Anthropic(), model, max_tokens

    def complete(self, system, messages):
        r = self._c.messages.create(model=self.model, max_tokens=self.max_tokens,
                                    system=system, messages=messages)
        return "".join(b.text for b in r.content if b.type == "text")


@dataclass
class GenerationResult:
    success: bool
    pattern: Pattern | None = None
    report: ValidationReport | None = None
    attempts: int = 0
    last_problems: list[str] = field(default_factory=list)


def extract_json(text: str) -> dict:
    """Parse JSON even if the model wrapped it in ```json fences or added prose."""
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start == -1 or end <= start:
            raise
        return json.loads(text[start:end + 1])


def generate_pattern(client: LLMClient, request: str, image_notes: str | None = None,
                     max_attempts: int = 3) -> GenerationResult:
    messages = build_messages(request, image_notes)
    result = GenerationResult(success=False)
    for attempt in range(1, max_attempts + 1):
        result.attempts = attempt
        raw = client.complete(SYSTEM_PROMPT, messages)
        problems: list[str] = []
        try:
            data = extract_json(raw)
            if data.get("error"):
                result.last_problems = [f"model refused: {data['error']}"]
                return result
            pattern = Pattern.model_validate(data)
            report = validate_pattern(pattern)
            result.pattern, result.report = pattern, report
            if report.ok:
                result.success, result.last_problems = True, []
                return result
            problems = [f"{i} Suggestion: {i.suggestion}" for i in report.errors]
        except json.JSONDecodeError as e:
            problems = [f"output was not valid JSON ({e})"]
        except ValidationError as e:
            problems = [f"schema error at {'.'.join(map(str, x['loc']))}: {x['msg']}" for x in e.errors()[:10]]
        result.last_problems = problems
        messages = build_messages(request, image_notes) + repair_message(raw, problems)
    return result
