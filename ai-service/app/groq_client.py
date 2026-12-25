import json
import logging
from typing import Any, Callable, TypeVar

from groq import Groq, RateLimitError

from app.config import settings

logger = logging.getLogger("krikbuzz-ai")
T = TypeVar("T")


class GroqService:
    def __init__(self) -> None:
        self.client = Groq(api_key=settings.groq_api_key, max_retries=0) if settings.groq_api_key else None
        self.fallback_client = (
            Groq(api_key=settings.groq_fallback_api_key, max_retries=0)
            if settings.groq_fallback_api_key
            else None
        )

    def _require_client(self) -> Groq:
        if not settings.groq_api_key:
            raise RuntimeError("GROQ_API_KEY is not configured on the AI service")
        if self.client is None:
            self.client = Groq(api_key=settings.groq_api_key, max_retries=0)
        return self.client

    def _get_fallback_client(self) -> Groq | None:
        if not settings.groq_fallback_api_key:
            return None
        if self.fallback_client is None:
            self.fallback_client = Groq(api_key=settings.groq_fallback_api_key, max_retries=0)
        return self.fallback_client

    def _call_with_fallback(self, fn: Callable[[Groq], T]) -> T:
        primary = self._require_client()
        try:
            return fn(primary)
        except RateLimitError:
            fallback = self._get_fallback_client()
            if fallback is None:
                raise
            logger.warning("Primary Groq API key rate-limited (429); retrying with fallback key")
            return fn(fallback)

    def chat_text(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
        max_tokens: int = 300,
        temperature: float = 0.2,
    ) -> str:
        def _invoke(client: Groq) -> str:
            completion = client.chat.completions.create(
                model=model or settings.groq_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=temperature,
                max_tokens=max_tokens,
                timeout=settings.request_timeout_seconds,
            )
            content = completion.choices[0].message.content or ""
            return content.strip()

        return self._call_with_fallback(_invoke)

    def chat_json(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
    ) -> dict[str, Any]:
        def _invoke(client: Groq) -> dict[str, Any]:
            completion = client.chat.completions.create(
                model=model or settings.groq_moderation_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.0,
                max_tokens=300,
                response_format={"type": "json_object"},
                timeout=settings.request_timeout_seconds,
            )
            raw = (completion.choices[0].message.content or "").strip()
            parsed = json.loads(raw)
            if not isinstance(parsed, dict):
                raise ValueError("LLM moderation response is not a JSON object")
            return parsed

        return self._call_with_fallback(_invoke)


groq_service = GroqService()
