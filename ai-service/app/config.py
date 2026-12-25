from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    groq_api_key: str = ""
    groq_commentary_api_key: str = ""
    groq_moderation_api_key: str = ""
    groq_fallback_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    groq_commentary_model: str = "qwen/qwen3.8-27b"
    groq_moderation_model: str = "openai/gpt-oss-safeguard-20b"
    internal_api_key: str = ""
    request_timeout_seconds: float = 8.0
    max_context_bytes: int = 16384
    moderation_policy_version: str = "v1"


settings = Settings()
