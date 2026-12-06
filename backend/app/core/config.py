from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://stitch:stitch@localhost:5432/stitchcraft"

    jwt_secret: str = "change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    ai_provider: str = "mock"  # "mock" or "anthropic"
    anthropic_api_key: str = ""
    ai_model: str = "claude-sonnet-5-5"
    ai_timeout_seconds: int = 30
    ai_max_retries: int = 2  # corrective retries after the first attempt
    max_description_chars: int = 500
    generate_limit_per_hour: int = 10

    waste_buffer: float = 0.15
    # Vite dev server. Override with CORS_ORIGINS='["https://your-site.example"]' (JSON list) in .env.
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
