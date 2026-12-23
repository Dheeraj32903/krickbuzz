import json
from typing import Any

from groq import Groq

from app.config import settings


class GroqService:
    def __init__(self) -> None:
        self.client = Groq(api_key=settings.groq_api_key, max_retries=0) if settings.groq_api_key else None

    def _require_client(self) -> Groq:
        if not settings.groq_api_key:
            raise RuntimeError("GROQ_API_KEY is not configured on the AI service")
        if self.client is None:
            self.client = Groq(api_key=settings.groq_api_key, max_retries=0)
        return self.client

    def chat_text(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
        max_tokens: int = 300,
        temperature: float = 0.2,
    ) -> str:
        client = self._require_client()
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

    def chat_json(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
    ) -> dict[str, Any]:
        client = self._require_client()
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


groq_service = GroqService()
