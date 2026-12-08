
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.pattern import PatternSummary


ProjectStatus = Literal["draft", "in_progress", "completed"]


class ProjectCreate(BaseModel):
    project_name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    difficulty: str | None = Field(default=None, max_length=30)
    status: ProjectStatus = "draft"


class ProjectUpdate(BaseModel):
    project_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )
    description: str | None = Field(default=None, max_length=2000)
    difficulty: str | None = Field(default=None, max_length=30)
    status: ProjectStatus | None = None


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    project_name: str
    description: str | None
    difficulty: str | None
    status: str | None
    created_at: datetime
    updated_at: datetime
    pattern_count: int = 0


class ProjectDetail(ProjectOut):
    patterns: list[PatternSummary] = Field(default_factory=list)
