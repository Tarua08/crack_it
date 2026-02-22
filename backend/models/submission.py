"""Submission ORM model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from database import Base

if TYPE_CHECKING:
    from models.problem import Problem
    from models.user import User


class Submission(Base):
    """A user's code submission for a problem."""

    __tablename__ = "submissions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True, nullable=False
    )
    problem_id: Mapped[int] = mapped_column(
        ForeignKey("problems.id"), index=True, nullable=False
    )
    language: Mapped[str] = mapped_column(String(20), nullable=False)
    code: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    runtime_ms: Mapped[int | None] = mapped_column(Integer)
    memory_kb: Mapped[int | None] = mapped_column(Integer)
    test_cases_passed: Mapped[int | None] = mapped_column(Integer)
    test_cases_total: Mapped[int | None] = mapped_column(Integer)
    ai_review: Mapped[Any | None] = mapped_column(JSONB)
    ai_score: Mapped[int | None] = mapped_column(Integer)
    time_spent_seconds: Mapped[int | None] = mapped_column(Integer)
    hints_used: Mapped[int] = mapped_column(
        Integer, server_default=text("0")
    )
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # ── Relationships ────────────────────────────────────────────────
    user: Mapped["User"] = relationship(
        back_populates="submissions", lazy="selectin"
    )
    problem: Mapped["Problem"] = relationship(
        back_populates="submissions", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<Submission {self.id} status={self.status!r}>"
