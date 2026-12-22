import json
import logging
import time
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException

from app.config import settings
from app.groq_client import groq_service
from app.prompts import (
    ASK_MATCH_SYSTEM_PROMPT,
    COMMENTARY_SYSTEM_PROMPT,
    MODERATION_SYSTEM_PROMPT,
)
from app.schemas import (
    AskRequest,
    AskResponse,
    CommentaryRequest,
    CommentaryResponse,
    ModerationRequest,
    ModerationResponse,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("krikbuzz-ai")

app = FastAPI(title="Krikbuzz Live AI Service", version="1.0.0")

# Simple cooldown so background commentary never exhausts Groq rate limits for user chat/ask calls
_commentary_backoff_until = 0.0


def verify_internal_key(x_internal_key: Optional[str] = Header(default=None)) -> None:
    if settings.internal_api_key and x_internal_key != settings.internal_api_key:
        raise HTTPException(status_code=403, detail="Invalid internal API key")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "groq_configured": bool(settings.groq_api_key),
        "ask_model": settings.groq_model,
        "commentary_model": settings.groq_commentary_model,
        "moderation_model": settings.groq_moderation_model,
    }


@app.post("/ai/commentary", response_model=CommentaryResponse, dependencies=[Depends(verify_internal_key)])
def generate_commentary(req: CommentaryRequest):
    global _commentary_backoff_until
    if time.monotonic() < _commentary_backoff_until:
        raise HTTPException(status_code=429, detail="Commentary cooling down to preserve Groq quota")

    try:
        user_prompt = (
            f"Match context: {req.batting_team} batting vs {req.bowling_team}, "
            f"Innings {req.innings}, Over {req.over}, Ball {req.ball_in_over}.\n"
            f"Bowler: {req.bowler} to Batsman: {req.batsman}.\n"
            f"Result: runs_off_bat={req.runs_off_bat}, extra_type={req.extra_type}, "
            f"extra_runs={req.extra_runs}, total_runs={req.total_runs}, "
            f"is_legal={req.is_legal}, is_wicket={req.is_wicket}, wicket_type={req.wicket_type}.\n"
            f"Updated score: {req.score_display}."
        )
        commentary = groq_service.chat_text(
            COMMENTARY_SYSTEM_PROMPT,
            user_prompt,
            model=settings.groq_commentary_model,
            max_tokens=300,
            temperature=0.4,
        )
        if not commentary:
            raise HTTPException(status_code=502, detail="Empty commentary from LLM")
        return CommentaryResponse(commentary=commentary)
    except HTTPException:
        raise
    except Exception as exc:
        if "429" in str(exc) or "rate_limit" in str(exc).lower():
            _commentary_backoff_until = time.monotonic() + 15.0
            logger.warning("Groq rate limit hit for commentary; backing off 15s to preserve chat/ask quota")
        else:
            logger.exception("Commentary generation failed")
        raise HTTPException(status_code=503, detail=f"AI commentary unavailable: {exc}")


@app.post("/ai/moderate", response_model=ModerationResponse, dependencies=[Depends(verify_internal_key)])
def moderate_chat(req: ModerationRequest):
    try:
        result = groq_service.chat_json(
            MODERATION_SYSTEM_PROMPT,
            f"Message to moderate:\n{req.text}",
            model=settings.groq_moderation_model,
        )
        allowed = bool(result.get("allowed"))
        reason = str(result.get("reason") or "")
        return ModerationResponse(allowed=allowed, reason=reason)
    except Exception as exc:
        logger.exception("Moderation check failed")
        raise HTTPException(status_code=503, detail=f"AI moderation unavailable: {exc}")


@app.post("/ai/ask", response_model=AskResponse, dependencies=[Depends(verify_internal_key)])
def ask_match(req: AskRequest):
    try:
        context_json = json.dumps(req.context, indent=2)
        user_prompt = (
            f"Verified match data (JSON):\n{context_json}\n\n"
            f"Fan question: {req.question}"
        )
        answer = groq_service.chat_text(
            ASK_MATCH_SYSTEM_PROMPT,
            user_prompt,
            model=settings.groq_model,
            max_tokens=500,
            temperature=0.1,
        )
        if not answer:
            raise HTTPException(status_code=502, detail="Empty answer from LLM")
        return AskResponse(answer=answer)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Ask the Match failed")
        raise HTTPException(status_code=503, detail=f"AI assistant unavailable: {exc}")
