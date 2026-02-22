"""UserProgress ORM model."""

from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Integer, Numeric, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

if TYPE_CHECKING:
    from models.topic import Topic
    from models.user import User


class UserProgress(Base):
    """Tracks a user's progress within a specific topic."""

    __tablename__ = "user_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "topic_id", name="uq_user_topic_progress"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True, nullable=False
    )
    topic_id: Mapped[int] = mapped_column(
        ForeignKey("topics.id"), index=True, nullable=False
    )
    problems_attempted: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    problems_solved: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    easy_solved: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    medium_solved: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    hard_solved: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    mastery_score: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), server_default="0"
    )
    avg_time_seconds: Mapped[int | None] = mapped_column(Integer)
    avg_hints_used: Mapped[Decimal | None] = mapped_column(Numeric(3, 1))
    last_practiced: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )

    # ── Relationships ────────────────────────────────────────────────
    user: Mapped["User"] = relationship(
        back_populates="progress", lazy="selectin"
    )
    topic: Mapped["Topic"] = relationship(
        back_populates="user_progress", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<UserProgress user={self.user_id} topic={self.topic_id}>"
