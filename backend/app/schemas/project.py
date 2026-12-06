from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.pattern import PatternSummary

ProjectStatus = Literal["draft", "in_progress", "completed"]


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    yarn_type_id: int | None = None
    status: ProjectStatus = "draft"


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    yarn_type_id: int | None = None
    status: ProjectStatus | None = None


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    description: str | None
    yarn_type_id: int | None
    status: ProjectStatus
    created_at: datetime
    pattern_count: int = 0


class ProjectDetail(ProjectOut):
    patterns: list[PatternSummary] = []
