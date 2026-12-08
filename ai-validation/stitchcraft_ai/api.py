"""FastAPI router. Member 2 mounts it with:  app.include_router(router)
POST /ai/generate  {description, image_notes?} -> pattern + rounds + text + validation
POST /ai/validate  <Pattern JSON>              -> validation report (for user-edited patterns)
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from .schema import Pattern
from .generator import generate_pattern, AnthropicClient
from .validator import validate_pattern
from .render import render_pattern
from .export import to_round_records, estimation_inputs

router = APIRouter(prefix="/ai", tags=["ai"])


class GenerateRequest(BaseModel):
    description: str = Field(min_length=3, max_length=1000)
    image_notes: str | None = Field(None, max_length=1000)   # stretch goal: image analysis text


def get_llm_client():
    return AnthropicClient()          # tests override this dependency


def _body(p: Pattern, report):
    return {"pattern": p.model_dump(mode="json"), "instructions_text": render_pattern(p),
            "rounds": to_round_records(p), "estimation_inputs": estimation_inputs(p),
            "validation": report.to_dict()}


@router.post("/generate")
def generate(req: GenerateRequest, client=Depends(get_llm_client)):
    result = generate_pattern(client, req.description, req.image_notes)
    if result.pattern is None:
        raise HTTPException(422, {"message": "could not produce a pattern",
                                  "problems": result.last_problems})
    return {"success": result.success, "attempts": result.attempts,
            **_body(result.pattern, result.report)}


@router.post("/validate")
def validate(pattern: Pattern):
    report = validate_pattern(pattern)
    return {"success": report.ok, **_body(pattern, report)}
