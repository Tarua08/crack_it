"""StudyPlan ORM model."""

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
    from models.company import Company
    from models.user import User


class StudyPlan(Base):
    """A personalised study plan generated for a user."""

    __tablename__ = "study_plans"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True, nullable=False
    )
    title: Mapped[str | None] = mapped_column(String(200))
    target_company_id: Mapped[int | None] = mapped_column(
        ForeignKey("companies.id"), index=True
    )
    total_days: Mapped[int | None] = mapped_column(Integer)
    experience_level: Mapped[str | None] = mapped_column(String(20))
    plan_data: Mapped[Any | None] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(
        String(20), server_default=text("'active'")
    )
    current_day: Mapped[int] = mapped_column(
        Integer, server_default=text("1")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # ── Relationships ────────────────────────────────────────────────
    user: Mapped["User"] = relationship(
        back_populates="study_plans", lazy="selectin"
    )
    target_company: Mapped["Company | None"] = relationship(
        back_populates="study_plans", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<StudyPlan {self.title!r} status={self.status!r}>"
