"""MockInterview ORM model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import DateTime, ForeignKey, Integer, String, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from database import Base

if TYPE_CHECKING:
    from models.user import User


class MockInterview(Base):
    """AI-driven mock interview session."""

    __tablename__ = "mock_interviews"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True, nullable=False
    )
    company_style: Mapped[str | None] = mapped_column(String(50))
    difficulty: Mapped[str | None] = mapped_column(String(10))
    topic: Mapped[str | None] = mapped_column(String(50))
    problem_id: Mapped[int | None] = mapped_column(
        ForeignKey("problems.id"), index=True
    )
    duration_seconds: Mapped[int | None] = mapped_column(Integer)
    conversation: Mapped[Any | None] = mapped_column(JSONB)
    feedback: Mapped[Any | None] = mapped_column(JSONB)
    overall_score: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[str | None] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # ── Relationships ────────────────────────────────────────────────
    user: Mapped["User"] = relationship(
        back_populates="mock_interviews", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<MockInterview {self.id} status={self.status!r}>"
