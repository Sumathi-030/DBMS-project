from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, Numeric, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.services.validator import analyze_pattern


class Pattern(Base):
    """One generated version of a pattern. pattern_rounds is canonical;
    pattern_json is the snapshot exactly as the AI returned it."""

    __tablename__ = "patterns"
    __table_args__ = (UniqueConstraint("project_id", "version", name="uq_pattern_project_version"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    yarn_type_id: Mapped[int | None] = mapped_column(
        ForeignKey("yarn_types.id", ondelete="SET NULL"), index=True
    )
    version: Mapped[int] = mapped_column(Integer, default=1)
    pattern_json: Mapped[dict] = mapped_column(JSON)
    total_stitches: Mapped[int | None] = mapped_column(Integer)
    est_yards: Mapped[float | None] = mapped_column(Numeric(10, 2))
    est_cost: Mapped[float | None] = mapped_column(Numeric(10, 2))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    project: Mapped["Project"] = relationship(back_populates="patterns")
    yarn_type: Mapped["YarnType | None"] = relationship()
    rounds: Mapped[list["PatternRound"]] = relationship(
        back_populates="pattern",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="PatternRound.round_number",
    )

    @property
    def is_valid(self) -> bool:
        """True when the stored rounds have no stitch-count problems (recomputed, never stale)."""
        return not analyze_pattern(self.rounds)["issues"]
