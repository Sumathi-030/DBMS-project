from sqlalchemy import Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class YarnType(Base):
    __tablename__ = "yarn_types"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    weight: Mapped[str] = mapped_column(String(30))  # lace, fingering, sport, dk, worsted, bulky, super_bulky
    yards_per_skein: Mapped[int] = mapped_column(Integer)
    price: Mapped[float] = mapped_column(Numeric(10, 2))
