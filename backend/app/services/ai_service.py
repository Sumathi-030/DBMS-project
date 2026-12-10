"""AI service: description in -> validated PatternDraft out.

The LLM is only ever called from here (server side), so the API key stays secret.
Flow: call LLM -> parse JSON -> Pydantic check -> stitch-count validator.
If either check fails, the errors are sent back to the LLM and it tries again.
"""
import json
import re

from pydantic import ValidationError

from app.core.config import get_settings
from app.schemas.pattern import PatternDraft
from app.services.samples import SAMPLE_PATTERN
from app.services.validator import validate_pattern

settings = get_settings()

SYSTEM_PROMPT = """You are a crochet pattern designer for amigurumi and other pieces worked in the round.
Reply with ONE JSON object and nothing else (no markdown, no commentary).

Schema:
{
  "title": string,
  "difficulty": "beginner" | "intermediate" | "advanced",
  "yarn_weight": "lace" | "fingering" | "sport" | "dk" | "worsted" | "bulky" | "super_bulky",
  "hook_size_mm": number,
  "rounds": [
    {
      "round_number": integer starting at 1 and increasing by 1,
      "instructions": string (human-readable, ends with the stitch count in brackets),
      "ops": [{"type": one of "mr","sc","hdc","dc","inc","dec","ch","sl_st", "repeat": integer >= 1}],
      "expected_total": integer (stitches in this round after finishing it)
    }
  ]
}

Rules:
- "ops" lists the TOTAL number of each stitch type in the round (order is described in "instructions").
- "inc" = 2 sc in one stitch (+1 net). "dec" = sc2tog (2 stitches become 1).
- Round 1 is a magic ring: use {"type": "mr", "repeat": 1} plus the starting sc stitches.
- Every later round must work into exactly the number of stitches the previous round produced:
  sc/hdc/dc use 1 stitch each, inc uses 1, dec uses 2.
- Double-check the arithmetic before answering."""


class AIServiceError(Exception):
    pass


class MockProvider:
    """Returns a fixed, valid pattern. Lets the team develop without an API key."""

    def complete(self, system: str, messages: list[dict]) -> str:
        return json.dumps(SAMPLE_PATTERN)


class AnthropicProvider:
    def complete(self, system: str, messages: list[dict]) -> str:
        if not settings.anthropic_api_key:
            raise AIServiceError("ANTHROPIC_API_KEY is not set.")
        import anthropic

        client = anthropic.Anthropic(
            api_key=settings.anthropic_api_key, timeout=settings.ai_timeout_seconds
        )
        try:
            resp = client.messages.create(
                model=settings.ai_model, max_tokens=3000, system=system, messages=messages
            )
        except anthropic.APIError as exc:  # timeouts, rate limits, 5xx, auth
            raise AIServiceError(f"LLM request failed: {exc.__class__.__name__}") from exc
        return resp.content[0].text

class GeminiProvider:
    """Generates crochet patterns using Google's Gemini API."""

    def complete(self, system: str, messages: list[dict]) -> str:
        if not settings.gemini_api_key:
            raise AIServiceError("GEMINI_API_KEY is not set.")

        from google import genai
        from google.genai import types

        contents = [
            types.Content(
                role="model" if message["role"] == "assistant" else "user",
                parts=[types.Part.from_text(text=message["content"])],
            )
            for message in messages
        ]

        client = genai.Client(api_key=settings.gemini_api_key)

        try:
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system,
                    response_mime_type="application/json",
                    max_output_tokens=3000,
                ),
            )
        except Exception as exc:
            raise AIServiceError(
                f"Gemini request failed: {exc.__class__.__name__}"
            ) from exc

        if not response.text:
            raise AIServiceError("Gemini returned an empty response.")

        return response.text

def get_provider():
    """Return the configured AI provider."""
    if settings.ai_provider == "anthropic":
        return AnthropicProvider()

    if settings.ai_provider == "gemini":
        return GeminiProvider()

    return MockProvider()


def _extract_json(raw: str) -> dict:
    """LLMs sometimes wrap JSON in ```json fences; take everything between the outer braces."""
    cleaned = re.sub(r"```(?:json)?", "", raw)
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("No JSON object found in the reply.")
    return json.loads(cleaned[start : end + 1])


def generate_pattern(description: str) -> tuple[PatternDraft, list[dict]]:
    """Return (draft, remaining_issues). remaining_issues is empty when the pattern is fully valid."""
    provider = get_provider()
    messages = [{"role": "user", "content": f"Design request: {description}"}]
    draft: PatternDraft | None = None
    issues: list[dict] = []

    for _ in range(settings.ai_max_retries + 1):
        raw = provider.complete(SYSTEM_PROMPT, messages)
        try:
            draft = PatternDraft.model_validate(_extract_json(raw))
        except (ValueError, ValidationError) as exc:  # bad JSON or schema mismatch
            draft = None
            feedback = f"Your reply was not valid against the schema: {str(exc)[:400]}. Return corrected JSON only."
        else:
            issues = validate_pattern(draft.rounds)
            if not issues:
                return draft, []
            lines = "; ".join(f"round {i['round']}: {i['message']}" for i in issues)
            feedback = f"Stitch-count errors found: {lines}. Fix them and return the full corrected JSON only."

        messages += [
            {"role": "assistant", "content": raw},
            {"role": "user", "content": feedback},
        ]

    if draft is None:
        raise AIServiceError("The AI did not return a usable pattern. Please try again.")
    return draft, issues  # best effort: caller shows the pattern with warnings
