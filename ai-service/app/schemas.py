from typing import Any, Optional
from pydantic import BaseModel, Field


class CommentaryRequest(BaseModel):
    batting_team: str
    bowling_team: str
    innings: int
    over: int
    ball_in_over: int
    batsman: str
    bowler: str
    runs_off_bat: int
    extra_runs: int = 0
    extra_type: str = "NONE"
    total_runs: int
    is_legal: bool
    is_wicket: bool = False
    wicket_type: Optional[str] = None
    score_display: str


class CommentaryResponse(BaseModel):
    commentary: str


class ModerationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)


class ModerationResponse(BaseModel):
    allowed: bool
    reason: str = ""


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    context: dict[str, Any] = Field(default_factory=dict)


class AskResponse(BaseModel):
    answer: str
