"""Topic ORM model."""

from __future__ import annotations

from typing import TYPE_CHECKING, List

from sqlalchemy import Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

if TYPE_CHECKING:
    from models.problem import Problem
    from models.user_progress import UserProgress


class Topic(Base):
    """DSA / interview topic category."""

    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )
    icon: Mapped[str | None] = mapped_column(String(10))
    color: Mapped[str | None] = mapped_column(String(7))
    description: Mapped[str | None] = mapped_column(Text)
    order_index: Mapped[int | None] = mapped_column(Integer)

    # ── Relationships ────────────────────────────────────────────────
    problems: Mapped[List["Problem"]] = relationship(
        back_populates="topic", lazy="selectin"
    )
    user_progress: Mapped[List["UserProgress"]] = relationship(
        back_populates="topic", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<Topic {self.name!r}>"
