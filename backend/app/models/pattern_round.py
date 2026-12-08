
import uuid
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class PatternRound(Base):
    __tablename__ = "pattern_rounds"

    __table_args__ = (
        UniqueConstraint(
            "pattern_id",
            "round_number",
            name="uq_pattern_round_number",
        ),
        CheckConstraint(
            "round_number > 0",
            name="ck_pattern_rounds_number_positive",
        ),
        CheckConstraint(
            "stitch_count >= 0",
            name="ck_pattern_rounds_stitch_count_nonnegative",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        server_default=func.gen_random_uuid(),
    )

    pattern_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("patterns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    round_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    instruction: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    stitch_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    pattern: Mapped["Pattern"] = relationship(
        back_populates="rounds",
    )
