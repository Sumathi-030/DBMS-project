from sqlalchemy import JSON, ForeignKey, Integer, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class PatternRound(Base):
    __tablename__ = "pattern_rounds"
    __table_args__ = (UniqueConstraint("pattern_id", "round_number", name="uq_round_pattern_number"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    pattern_id: Mapped[int] = mapped_column(ForeignKey("patterns.id", ondelete="CASCADE"), index=True)
    round_number: Mapped[int] = mapped_column(Integer)
    instructions: Mapped[str] = mapped_column(Text)
    ops: Mapped[list] = mapped_column(JSON)  # [{"type": "inc", "repeat": 6}, ...]
    expected_total: Mapped[int] = mapped_column(Integer)  # what the AI claimed
    computed_total: Mapped[int | None] = mapped_column(Integer)  # what the validator computed

    pattern: Mapped["Pattern"] = relationship(back_populates="rounds")
