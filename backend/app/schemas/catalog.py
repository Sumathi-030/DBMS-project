
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class YarnOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    yarn_name: str
    yarn_weight: str
    yards_per_skein: Decimal
    price_per_skein: Decimal


class TutorialOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    description: str | None = None
    difficulty: str
    category: str | None = None
    video_url: str | None = None
    thumbnail_url: str | None = None
    is_saved: bool = False
