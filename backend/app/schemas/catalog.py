from pydantic import BaseModel, ConfigDict


class YarnOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    weight: str
    yards_per_skein: int
    price: float


class TutorialOut(BaseModel):
    id: int
    title: str
    content: str
    difficulty: str
    is_saved: bool = False
