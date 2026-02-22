"""User ORM model."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING, List

from sqlalchemy import Date, DateTime, Integer, String, Text, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from database import Base

if TYPE_CHECKING:
    from models.ai_chat_session import AIChatSession
    from models.daily_activity import DailyActivity
    from models.mock_interview import MockInterview
    from models.study_plan import StudyPlan
    from models.submission import Submission
    from models.user_progress import UserProgress


class User(Base):
    """Registered user account."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    firebase_uid: Mapped[str] = mapped_column(
        String(128), unique=True, nullable=False
    )
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )
    display_name: Mapped[str | None] = mapped_column(String(100))
    avatar_url: Mapped[str | None] = mapped_column(Text)
    plan: Mapped[str] = mapped_column(
        String(20), server_default=text("'free'")
    )
    target_company: Mapped[str | None] = mapped_column(String(50))
    experience_level: Mapped[str | None] = mapped_column(String(20))
    daily_goal: Mapped[int] = mapped_column(Integer, server_default=text("3"))
    streak_count: Mapped[int] = mapped_column(
        Integer, server_default=text("0")
    )
    longest_streak: Mapped[int] = mapped_column(
        Integer, server_default=text("0")
    )
    last_active_date: Mapped[date | None] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # ── Relationships ────────────────────────────────────────────────
    submissions: Mapped[List["Submission"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    progress: Mapped[List["UserProgress"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    study_plans: Mapped[List["StudyPlan"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    daily_activities: Mapped[List["DailyActivity"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    mock_interviews: Mapped[List["MockInterview"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    chat_sessions: Mapped[List["AIChatSession"]] = relationship(
        back_populates="user", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<User {self.email!r}>"
