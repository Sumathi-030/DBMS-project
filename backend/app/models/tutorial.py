
import uuid
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    Text,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Tutorial(Base):
    __tablename__ = "tutorials"

    __table_args__ = (
        CheckConstraint(
            "difficulty IN ('Beginner', 'Intermediate', 'Advanced')",
            name="ck_tutorials_difficulty",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        server_default=func.gen_random_uuid(),
    )

    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    difficulty: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    category: Mapped[str | None] = mapped_column(
        String(80),
        nullable=True,
    )

    video_url: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    thumbnail_url: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    saved_by: Mapped[list["SavedTutorial"]] = relationship(
        back_populates="tutorial",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class SavedTutorial(Base):
    __tablename__ = "saved_tutorials"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )

    tutorial_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("tutorials.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    )

    saved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    user: Mapped["User"] = relationship(
        back_populates="saved_tutorials",
    )

    tutorial: Mapped["Tutorial"] = relationship(
        back_populates="saved_by",
    )
