
import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Numeric,
    String,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class YarnType(Base):
    __tablename__ = "yarn_types"

    __table_args__ = (
        CheckConstraint(
            "yards_per_skein > 0",
            name="ck_yarn_yards_positive",
        ),
        CheckConstraint(
            "price_per_skein >= 0",
            name="ck_yarn_price_nonnegative",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        server_default=func.gen_random_uuid(),
    )

    yarn_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    yarn_weight: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    yards_per_skein: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
    )

    price_per_skein: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )
