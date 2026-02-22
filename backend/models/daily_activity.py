"""DailyActivity ORM model."""

from __future__ import annotations

import uuid
from datetime import date

from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

if TYPE_CHECKING:
    from models.user import User


class DailyActivity(Base):
    """Aggregated daily activity metrics for a user."""

    __tablename__ = "daily_activities"
    __table_args__ = (
        UniqueConstraint("user_id", "date", name="uq_user_daily_activity"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True, nullable=False
    )
    date: Mapped[date] = mapped_column(Date, nullable=False)
    problems_solved: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    problems_attempted: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    time_spent_seconds: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    xp_earned: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )

    # ── Relationships ────────────────────────────────────────────────
    user: Mapped["User"] = relationship(
        back_populates="daily_activities", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<DailyActivity user={self.user_id} date={self.date}>"
