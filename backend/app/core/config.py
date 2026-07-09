from functools import lru_cache
from pathlib import Path

from pydantic import AnyUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    bot_token: str = Field(min_length=1)
    database_url: str = Field(min_length=1)
    webapp_url: AnyUrl
    api_base_url: AnyUrl
    telegram_init_data_ttl_seconds: int = Field(default=86_400, ge=60)
    scheduler_interval_seconds: int = Field(default=60, ge=10)
    telegram_auth_bypass: bool = False
    dev_telegram_user_id: int = 1
    app_env: str = "development"
    log_level: str = "INFO"
    enable_bot_polling: bool = True  # Can be disabled in development to avoid conflicts

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
