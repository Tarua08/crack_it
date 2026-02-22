"""Company ORM model."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, List

from sqlalchemy import String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

if TYPE_CHECKING:
    from models.problem import CompanyProblem
    from models.study_plan import StudyPlan


class Company(Base):
    """Target company for interview preparation."""

    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )
    logo_url: Mapped[str | None] = mapped_column(Text)
    color: Mapped[str | None] = mapped_column(String(7))
    description: Mapped[str | None] = mapped_column(Text)
    interview_process: Mapped[str | None] = mapped_column(Text)
    focus_topics: Mapped[Any | None] = mapped_column(JSONB)
    difficulty_level: Mapped[str | None] = mapped_column(String(20))
    tips: Mapped[str | None] = mapped_column(Text)

    # ── Relationships ────────────────────────────────────────────────
    company_problems: Mapped[List["CompanyProblem"]] = relationship(
        back_populates="company", lazy="selectin"
    )
    study_plans: Mapped[List["StudyPlan"]] = relationship(
        back_populates="target_company", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<Company {self.name!r}>"
