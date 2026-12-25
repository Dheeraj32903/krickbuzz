import json
import logging
from typing import Any, Callable, TypeVar

from groq import Groq, RateLimitError

from app.config import settings

logger = logging.getLogger("krikbuzz-ai")
T = TypeVar("T")


class GroqService:
    def __init__(self) -> None:
        self._clients: dict[str, Groq] = {}

    def _get_client(self, api_key: str) -> Groq:
        client = self._clients.get(api_key)
        if client is None:
            client = Groq(api_key=api_key, max_retries=0)
            self._clients[api_key] = client
        return client

    def _ordered_keys(self, purpose: str) -> list[str]:
        if purpose == "commentary":
            candidates = [
                settings.groq_commentary_api_key,
                settings.groq_api_key,
                settings.groq_moderation_api_key,
                settings.groq_fallback_api_key,
            ]
        elif purpose == "moderation":
            candidates = [
                settings.groq_moderation_api_key,
                settings.groq_api_key,
                settings.groq_commentary_api_key,
                settings.groq_fallback_api_key,
            ]
        else:
            candidates = [
                settings.groq_api_key,
                settings.groq_fallback_api_key,
                settings.groq_commentary_api_key,
                settings.groq_moderation_api_key,
            ]

        unique: list[str] = []
        for raw in candidates:
            key = (raw or "").strip()
            if key and key not in unique:
                unique.append(key)
        return unique

    def _call_with_pool(self, purpose: str, fn: Callable[[Groq], T]) -> T:
        keys = self._ordered_keys(purpose)
        if not keys:
            raise RuntimeError("GROQ_API_KEY is not configured on the AI service")

        last_rate_error: RateLimitError | None = None
        for idx, key in enumerate(keys):
            client = self._get_client(key)
            try:
                return fn(client)
            except RateLimitError as exc:
                last_rate_error = exc
                if idx + 1 < len(keys):
                    logger.warning(
                        "Groq key #%d rate-limited (429) for %s; failing over to next key",
                        idx + 1,
                        purpose,
                    )
        assert last_rate_error is not None
        raise last_rate_error

    def chat_text(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
        max_tokens: int = 300,
        temperature: float = 0.2,
        purpose: str = "ask",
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

        return self._call_with_pool(purpose, _invoke)

    def chat_json(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
        purpose: str = "moderation",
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

        return self._call_with_pool(purpose, _invoke)


groq_service = GroqService()
