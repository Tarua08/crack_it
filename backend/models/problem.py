"""Problem and CompanyProblem ORM models."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Any, List

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from database import Base

if TYPE_CHECKING:
    from models.company import Company
    from models.submission import Submission
    from models.topic import Topic


class Problem(Base):
    """Coding problem / challenge."""

    __tablename__ = "problems"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(
        String(200), unique=True, nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text)
    difficulty: Mapped[str | None] = mapped_column(String(20))
    topic_id: Mapped[int | None] = mapped_column(
        ForeignKey("topics.id"), index=True
    )
    hints: Mapped[Any | None] = mapped_column(JSONB)
    constraints: Mapped[str | None] = mapped_column(Text)
    examples: Mapped[Any | None] = mapped_column(JSONB)
    starter_code: Mapped[Any | None] = mapped_column(JSONB)
    solution_code: Mapped[Any | None] = mapped_column(JSONB)
    solution_explanation: Mapped[str | None] = mapped_column(Text)
    time_complexity: Mapped[str | None] = mapped_column(String(50))
    space_complexity: Mapped[str | None] = mapped_column(String(50))
    acceptance_rate: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    frequency_score: Mapped[int] = mapped_column(
        Integer, server_default="0"
    )
    tags: Mapped[Any | None] = mapped_column(JSONB)
    is_premium: Mapped[bool] = mapped_column(
        Boolean, server_default="false"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # ── Relationships ────────────────────────────────────────────────
    topic: Mapped["Topic | None"] = relationship(
        back_populates="problems", lazy="selectin"
    )
    submissions: Mapped[List["Submission"]] = relationship(
        back_populates="problem", lazy="selectin"
    )
    company_problems: Mapped[List["CompanyProblem"]] = relationship(
        back_populates="problem", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<Problem {self.title!r}>"


class CompanyProblem(Base):
    """Association between a company and a problem it has asked."""

    __tablename__ = "company_problems"
    __table_args__ = (
        UniqueConstraint("company_id", "problem_id", name="uq_company_problem"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    company_id: Mapped[int] = mapped_column(
        ForeignKey("companies.id"), index=True, nullable=False
    )
    problem_id: Mapped[int] = mapped_column(
        ForeignKey("problems.id"), index=True, nullable=False
    )
    frequency: Mapped[str | None] = mapped_column(String(20))
    last_reported: Mapped[date | None] = mapped_column(Date)

    # ── Relationships ────────────────────────────────────────────────
    company: Mapped["Company"] = relationship(
        back_populates="company_problems", lazy="selectin"
    )
    problem: Mapped["Problem"] = relationship(
        back_populates="company_problems", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<CompanyProblem company={self.company_id} problem={self.problem_id}>"
