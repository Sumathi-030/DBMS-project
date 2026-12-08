"""JSON schema (Pydantic v2) for a crochet pattern.

The LLM must return JSON matching `Pattern`. The same models are reused by
FastAPI (request/response bodies) and by the validator, so there is one
source of truth. Export the raw JSON Schema with `Pattern.model_json_schema()`.
"""
from __future__ import annotations
from typing import Literal, Optional
from pydantic import BaseModel, Field, model_validator

StitchType = Literal["ch", "sl_st", "sc", "hdc", "dc", "tr", "inc", "dec"]
Difficulty = Literal["beginner", "easy", "intermediate", "advanced"]
ProjectType = Literal["amigurumi", "flat", "other"]


class Step(BaseModel):
    """Either a single stitch run ({stitch, count}) or a repeated group
    ({repeat, steps}). Example: (sc, inc) x 6 ->
    {"repeat": 6, "steps": [{"stitch": "sc"}, {"stitch": "inc"}]}"""
    stitch: Optional[StitchType] = None
    count: int = Field(1, ge=1, le=100)
    repeat: int = Field(1, ge=1, le=50)
    steps: Optional[list["Step"]] = None

    @model_validator(mode="after")
    def _leaf_xor_group(self):
        if (self.stitch is None) == (self.steps is None):
            raise ValueError("a step needs either 'stitch' or 'steps', not both/neither")
        if self.stitch is not None and self.repeat != 1:
            raise ValueError("'repeat' is only allowed on groups; use 'count' for a stitch run")
        if self.steps is not None and not self.steps:
            raise ValueError("'steps' must not be empty")
        return self


class Row(BaseModel):
    number: int = Field(ge=1)
    kind: Literal["foundation", "round", "row"] = "round"
    starts_in_ring: bool = False          # e.g. "6 sc in magic ring"
    steps: list[Step] = Field(min_length=1)
    total_stitches: int = Field(ge=0, description="Stitch count at END of this row")
    note: Optional[str] = None


class Pattern(BaseModel):
    schema_version: int = 1               # stored with the JSON in patterns.version
    schema_version: str = "1.0"      # stored with the pattern JSON in the patterns table
    title: str = Field(min_length=1, max_length=120)
    description: str = ""
    difficulty: Difficulty
    project_type: ProjectType
    yarn_weight: str = "DK"
    hook_size_mm: float
    finished_size_cm: Optional[str] = None
    materials: list[str] = []
    rows: list[Row] = Field(min_length=1)
    notes: list[str] = []
