
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://stitch:stitch@localhost:5432/stitchcraft"

    jwt_secret: str = "change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    ai_provider: str = "mock"  # "mock", "anthropic", or "gemini"
    anthropic_api_key: str = ""
    ai_model: str = "claude-sonnet-5-5"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    ai_timeout_seconds: int = 30
    ai_max_retries: int = 2
    max_description_chars: int = 500
    generate_limit_per_hour: int = 10

    waste_buffer: float = 0.15

    # Allow the Vite frontend on ports 5173 and 5174.
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
