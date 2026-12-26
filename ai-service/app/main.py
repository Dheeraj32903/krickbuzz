import hmac
import json
import logging
import re
import time
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from groq import APIError, APITimeoutError, RateLimitError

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
_MAX_COMMENTARY_WORDS = 25


def verify_internal_key(x_internal_key: Optional[str] = Header(default=None)) -> None:
    if not settings.internal_api_key:
        logger.error("INTERNAL_API_KEY is not configured; refusing internal AI request")
        raise HTTPException(status_code=503, detail="AI service authentication is not configured")
    if not x_internal_key or not hmac.compare_digest(x_internal_key, settings.internal_api_key):
        raise HTTPException(status_code=403, detail="Invalid internal API key")


def _clean_and_validate_commentary(raw: str) -> str:
    cleaned = re.sub(r"\s+", " ", (raw or "").strip()).strip("\"'")
    if not cleaned:
        raise HTTPException(status_code=502, detail="Empty commentary from AI provider")
    # Ensure a single sentence without splitting on player initials like "R. Sharma".
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])(?<!\b[A-Z]\.)\s+", cleaned) if s.strip()]
    if len(sentences) != 1:
        raise HTTPException(status_code=502, detail="AI commentary must be a single sentence")
    sentence = sentences[0]
    if len(sentence.split()) > _MAX_COMMENTARY_WORDS:
        raise HTTPException(status_code=502, detail="AI commentary exceeded maximum word limit")
    return sentence


def _parse_strict_moderation(result: object) -> ModerationResponse:
    if not isinstance(result, dict):
        raise HTTPException(status_code=502, detail="Malformed moderation response")
    if "allowed" not in result:
        raise HTTPException(status_code=502, detail="Malformed moderation response")
    allowed = result["allowed"]
    if type(allowed) is not bool:
        raise HTTPException(status_code=502, detail="Malformed moderation response")
    reason = result.get("reason", "")
    if not isinstance(reason, str):
        raise HTTPException(status_code=502, detail="Malformed moderation response")
    return ModerationResponse(allowed=allowed, reason=reason.strip()[:200])


def _extract_retry_after(exc: RateLimitError, default_seconds: float = 15.0) -> float:
    response = getattr(exc, "response", None)
    headers = getattr(response, "headers", None) or {}
    raw = headers.get("retry-after")
    if raw:
        try:
            return max(5.0, min(60.0, float(raw)))
        except ValueError:
            pass
    return default_seconds


@app.get("/health")
def health():
    return {
        "status": "ok",
        "groq_configured": bool(settings.groq_api_key),
        "internal_auth_configured": bool(settings.internal_api_key),
        "ask_model": settings.groq_model,
        "commentary_model": settings.groq_commentary_model,
        "moderation_model": settings.groq_moderation_model,
    }


@app.post("/ai/commentary", response_model=CommentaryResponse, dependencies=[Depends(verify_internal_key)])
def generate_commentary(req: CommentaryRequest):
    global _commentary_backoff_until
    if time.monotonic() < _commentary_backoff_until:
        raise HTTPException(status_code=429, detail="Commentary cooling down")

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
        commentary_models = list(
            dict.fromkeys([settings.groq_commentary_model, "allam-2-7b", "openai/gpt-oss-20b"])
        )
        raw = None
        last_rate_exc: RateLimitError | None = None
        for idx, model_name in enumerate(commentary_models):
            try:
                raw = groq_service.chat_text(
                    COMMENTARY_SYSTEM_PROMPT,
                    user_prompt,
                    model=model_name,
                    max_tokens=300,
                    temperature=0.4,
                    purpose="commentary",
                )
                break
            except RateLimitError as exc:
                last_rate_exc = exc
                if idx + 1 < len(commentary_models):
                    logger.warning("Commentary model %s rate-limited; trying fallback model", model_name)
        if raw is None:
            assert last_rate_exc is not None
            raise last_rate_exc
        return CommentaryResponse(commentary=_clean_and_validate_commentary(raw))
    except HTTPException:
        raise
    except RateLimitError as exc:
        wait_seconds = _extract_retry_after(exc)
        _commentary_backoff_until = time.monotonic() + wait_seconds
        logger.warning("Groq rate limit hit for commentary; backing off %.0fs", wait_seconds)
        raise HTTPException(status_code=429, detail="AI commentary rate limited")
    except APITimeoutError:
        logger.warning("Groq timeout during commentary generation")
        raise HTTPException(status_code=504, detail="AI commentary timed out")
    except APIError:
        logger.exception("Groq API error during commentary generation")
        raise HTTPException(status_code=503, detail="AI commentary unavailable")
    except Exception:
        logger.exception("Unexpected error during commentary generation")
        raise HTTPException(status_code=503, detail="AI commentary unavailable")


@app.post("/ai/moderate", response_model=ModerationResponse, dependencies=[Depends(verify_internal_key)])
def moderate_chat(req: ModerationRequest):
    try:
        result = groq_service.chat_json(
            MODERATION_SYSTEM_PROMPT,
            f"<user_message>\n{req.text}\n</user_message>",
            model=settings.groq_moderation_model,
            purpose="moderation",
        )
        return _parse_strict_moderation(result)
    except HTTPException:
        raise
    except RateLimitError:
        logger.warning("Groq rate limit hit for moderation")
        raise HTTPException(status_code=429, detail="AI moderation rate limited")
    except APITimeoutError:
        logger.warning("Groq timeout during moderation")
        raise HTTPException(status_code=504, detail="AI moderation timed out")
    except (json.JSONDecodeError, ValueError):
        logger.warning("Malformed JSON returned by moderation model")
        raise HTTPException(status_code=502, detail="Malformed moderation response")
    except APIError:
        logger.exception("Groq API error during moderation")
        raise HTTPException(status_code=503, detail="AI moderation unavailable")
    except Exception:
        logger.exception("Unexpected error during moderation")
        raise HTTPException(status_code=503, detail="AI moderation unavailable")


@app.post("/ai/ask", response_model=AskResponse, dependencies=[Depends(verify_internal_key)])
def ask_match(req: AskRequest):
    try:
        context_json = json.dumps(req.context, indent=2, ensure_ascii=False)
        user_prompt = (
            f"<match_data>\n{context_json}\n</match_data>\n\n"
            f"<user_question>\n{req.question}\n</user_question>"
        )
        answer = groq_service.chat_text(
            ASK_MATCH_SYSTEM_PROMPT,
            user_prompt,
            model=settings.groq_model,
            max_tokens=500,
            temperature=0.1,
            purpose="ask",
        )
        if not answer:
            raise HTTPException(status_code=502, detail="Empty answer from AI provider")
        return AskResponse(answer=answer)
    except HTTPException:
        raise
    except RateLimitError:
        logger.warning("Groq rate limit hit for ask-the-match")
        raise HTTPException(status_code=429, detail="AI assistant rate limited")
    except APITimeoutError:
        logger.warning("Groq timeout during ask-the-match")
        raise HTTPException(status_code=504, detail="AI assistant timed out")
    except APIError:
        logger.exception("Groq API error during ask-the-match")
        raise HTTPException(status_code=503, detail="AI assistant unavailable")
    except Exception:
        logger.exception("Unexpected error during ask-the-match")
        raise HTTPException(status_code=503, detail="AI assistant unavailable")
