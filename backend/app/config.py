import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR.parent / ".env")
load_dotenv(BASE_DIR / ".env")


class Settings:
    APP_NAME: str = "SkillBridge AI"
    APP_ENV: str = os.getenv("APP_ENV", "development")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "skillbridge-ai-dev-secret-key-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'skillbridge.db').as_posix()}")
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost,https://localhost,capacitor://localhost,http://localhost:5173,http://127.0.0.1:5173,http://localhost:5175,http://127.0.0.1:5175,http://localhost:4173",
        ).split(",")
        if origin.strip()
    ]
    UPLOAD_DIR: Path = BASE_DIR / "uploads"
    AI_API_KEY: str = os.getenv("AI_API_KEY", "").strip()
    AI_API_BASE_URL: str = os.getenv("AI_API_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    AI_MODEL: str = os.getenv("AI_MODEL", "gpt-4o-mini")


settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
