from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    groq_commentary_model: str = "openai/gpt-oss-20b"
    groq_moderation_model: str = "openai/gpt-oss-20b"
    internal_api_key: str = ""


settings = Settings()
