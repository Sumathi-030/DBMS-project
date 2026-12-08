
from datetime import datetime
from enum import Enum
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class StitchType(str, Enum):
    sc = "sc"
    hdc = "hdc"
    dc = "dc"
    inc = "inc"
    dec = "dec"
    ch = "ch"
    sl_st = "sl_st"
    mr = "mr"


class StitchOp(BaseModel):
    type: StitchType
    repeat: int = Field(ge=1, le=300)


class RoundDraft(BaseModel):
    """One round exactly as the LLM must return it."""

    round_number: int = Field(ge=1)
    instructions: str = Field(min_length=1)
    ops: list[StitchOp] = Field(min_length=1)
    expected_total: int = Field(ge=1)


class PatternDraft(BaseModel):
    """The strict JSON schema the LLM output is checked against."""

    title: str = Field(min_length=1, max_length=200)
    difficulty: Literal["beginner", "intermediate", "advanced"]
    yarn_weight: str
    hook_size_mm: float = Field(gt=0, le=25)
    rounds: list[RoundDraft] = Field(min_length=1, max_length=60)

    @model_validator(mode="after")
    def rounds_are_sequential(self):
        numbers = [r.round_number for r in self.rounds]

        if numbers != list(range(1, len(numbers) + 1)):
            raise ValueError("round_number must run 1..N in order")

        return self


# ---------- API request/response models ----------

class GenerateRequest(BaseModel):
    description: str = Field(min_length=3, max_length=500)
    yarn_type_id: UUID | None = None


class RoundOut(BaseModel):
    round_number: int
    instructions: str
    ops: list[StitchOp]
    expected_total: int
    computed_total: int | None = None


class PatternOut(BaseModel):
    id: UUID
    project_id: UUID
    version: int
    title: str
    difficulty: str
    yarn_weight: str
    hook_size_mm: float
    yarn_type_id: UUID | None = None
    total_stitches: int | None = None
    est_yards: float | None = None
    est_cost: float | None = None
    is_valid: bool
    created_at: datetime
    rounds: list[RoundOut] = Field(default_factory=list)


class PatternSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    version: int
    total_stitches: int | None = None
    is_valid: bool
    created_at: datetime


class ValidationIssue(BaseModel):
    round: int
    code: str
    message: str
    stated: int | None = None
    computed: int | None = None


class ValidationResult(BaseModel):
    valid: bool
    issues: list[ValidationIssue]
    total_stitches: int


class EstimateOut(BaseModel):
    total_stitches: int
    yarn_weight: str
    yards_needed: float
    skeins_needed: int | None
    total_cost: float | None
    waste_buffer: float
    assumptions: str = (
        "Yards per stitch depend on yarn weight (approximate lookup table) "
        "plus a waste buffer; skeins are rounded up."
    )


class GenerateResponse(BaseModel):
    pattern: PatternOut
    issues: list[ValidationIssue]
    estimate: EstimateOut | None
    notice: str = (
        "AI-generated patterns can contain mistakes. "
        "Test a small swatch before you trust it."
    )
