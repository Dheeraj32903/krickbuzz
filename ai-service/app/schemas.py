import json
from typing import Any, Optional

from pydantic import BaseModel, Field, field_validator

from app.config import settings


class CommentaryRequest(BaseModel):
    batting_team: str = Field(..., min_length=1, max_length=100)
    bowling_team: str = Field(..., min_length=1, max_length=100)
    innings: int = Field(..., ge=1, le=2)
    over: int = Field(..., ge=1, le=50)
    ball_in_over: int = Field(..., ge=0, le=6)
    batsman: str = Field(..., min_length=1, max_length=100)
    bowler: str = Field(..., min_length=1, max_length=100)
    runs_off_bat: int = Field(..., ge=0, le=6)
    extra_runs: int = Field(default=0, ge=0, le=10)
    extra_type: str = Field(default="NONE", max_length=20)
    total_runs: int = Field(..., ge=0, le=16)
    is_legal: bool
    is_wicket: bool = False
    wicket_type: Optional[str] = Field(default=None, max_length=40)
    score_display: str = Field(..., min_length=1, max_length=50)


class CommentaryResponse(BaseModel):
    commentary: str


class ModerationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)

    @field_validator("text")
    @classmethod
    def validate_non_blank_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("text must not be blank")
        return stripped


class ModerationResponse(BaseModel):
    allowed: bool
    reason: str = ""


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    context: dict[str, Any] = Field(default_factory=dict)

    @field_validator("question")
    @classmethod
    def validate_non_blank_question(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("question must not be blank")
        return stripped

    @field_validator("context")
    @classmethod
    def validate_context_size(cls, value: dict[str, Any]) -> dict[str, Any]:
        encoded = json.dumps(value, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
        if len(encoded) > settings.max_context_bytes:
            raise ValueError(f"context exceeds maximum size of {settings.max_context_bytes} bytes")
        return value


class AskResponse(BaseModel):
    answer: str
