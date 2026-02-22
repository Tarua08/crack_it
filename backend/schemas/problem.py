from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProblemBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    difficulty: str
    description: str

    @field_validator("difficulty")
    @classmethod
    def validate_difficulty(cls, v: str) -> str:
        allowed = {"Easy", "Medium", "Hard"}
        if v not in allowed:
            raise ValueError(f"difficulty must be one of: {', '.join(sorted(allowed))}")
        return v


class ProblemListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    difficulty: str
    topic_name: Optional[str] = None
    acceptance_rate: Optional[float] = Field(None, ge=0.0, le=100.0)
    frequency_score: Optional[float] = Field(None, ge=0.0)
    is_premium: bool = False
    tags: list[str] = Field(default_factory=list)
    companies: list[str] = Field(default_factory=list)

    @field_validator("difficulty")
    @classmethod
    def validate_difficulty(cls, v: str) -> str:
        allowed = {"Easy", "Medium", "Hard"}
        if v not in allowed:
            raise ValueError(f"difficulty must be one of: {', '.join(sorted(allowed))}")
        return v


class ProblemDetail(ProblemListItem):
    description: str
    hints: list[str] = Field(default_factory=list)
    constraints: list[str] = Field(default_factory=list)
    examples: list[dict[str, Any]] = Field(default_factory=list)
    starter_code: Optional[dict[str, str]] = None
    solution_code: Optional[dict[str, str]] = None
    solution_explanation: Optional[str] = None
    time_complexity: Optional[str] = None
    space_complexity: Optional[str] = None


class ProblemListResponse(BaseModel):
    problems: list[ProblemListItem]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1, le=100)
    total_pages: int = Field(..., ge=0)
