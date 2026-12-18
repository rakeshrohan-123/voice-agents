import os
from typing import Optional
from pydantic import Field
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Core
    POSTGRES_USER: str = Field(default="postgres")
    POSTGRES_PASSWORD: str = Field(default="postgres")
    POSTGRES_DB: str = Field(default="voice_agents_db")
    POSTGRES_HOST: str = Field(default="localhost")
    POSTGRES_PORT: str = Field(default="5432")
    DATABASE_URL: Optional[str] = Field(default=None)

    # Local development: fall back to SQLite when Postgres is unreachable.
    DEV_SQLITE_FALLBACK: bool = Field(default=True)
    SQLITE_PATH: str = Field(default="./vayu_dev.db")
    UPLOAD_DIR: str = Field(default="./uploads")
    MAX_UPLOAD_MB: int = Field(default=25)

    # JWT
    SECRET_KEY: str = Field(default="supersecretjwtkey_12345")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    # Web
    FRONTEND_URL: str = Field(default="http://localhost:5173")
    CORS_ORIGINS: str = Field(default="http://localhost:5173,http://127.0.0.1:5173")
    # Comma-separated emails promoted to platform administrator on signup.
    ADMIN_EMAILS: str = Field(default="")

    # Voice runtime (Pipecat service)
    VOICE_RUNTIME_TOKEN: str = Field(default="dev-runtime-token")

    # Sarvam
    SARVAM_API_KEY: str = Field(default="")
    SARVAM_TTS_KEY: str = Field(default="")
    SARVAM_ORG_ID: str = Field(default="demo_org")
    SARVAM_WORKSPACE_ID: str = Field(default="demo_workspace")
    SARVAM_DEFAULT_APP_ID: str = Field(default="")
    SARVAM_CONNECTION_ID: str = Field(default="")
    SARVAM_AGENT_PHONE_NUMBER: str = Field(default="+918064264461")
    SARVAM_API_BASE: str = Field(default="https://api.sarvam.ai")
    SARVAM_APPS_BASE: str = Field(default="https://apps.sarvam.ai")
    SARVAM_CHAT_MODEL: str = Field(default="sarvam-105b-conversations")
    SARVAM_TTS_MODEL: str = Field(default="bulbul:v3")
    SARVAM_STT_MODEL: str = Field(default="saaras:v4")
    WEBHOOK_SECRET: str = Field(default="demo_webhook_secret")

    # Razorpay
    RAZORPAY_KEY_ID: str = Field(default="rzp_test_voice_agents")
    RAZORPAY_KEY_SECRET: str = Field(default="secret_demo")

    @property
    def model_api_key(self) -> str:
        """Key used for Speech/Text model APIs (falls back to the voice-agents key)."""
        return self.SARVAM_TTS_KEY or self.SARVAM_API_KEY

    @property
    def postgres_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return (
            f"postgresql+asyncpg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@"
            f"{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def admin_emails(self) -> set[str]:
        return {e.strip().lower() for e in self.ADMIN_EMAILS.split(",") if e.strip()}

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

settings = Settings()
