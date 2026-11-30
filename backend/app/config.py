from dataclasses import dataclass
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent

# Load backend/.env first if present, then root .env without overriding already-set env vars
if (BASE_DIR / ".env").exists():
    load_dotenv(BASE_DIR / ".env", override=False)
if (ROOT_DIR / ".env").exists():
    load_dotenv(ROOT_DIR / ".env", override=False)

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"


@dataclass(frozen=True)
class Settings:
    ai_provider: str
    gemini_api_key: str
    gemini_model: str
    gemini_timeout_seconds: int
    database_path: str
    stalled_days_threshold: int

    @property
    def gemini_enabled(self) -> bool:
        return self.ai_provider == "gemini" and bool(self.gemini_api_key)

    def to_public_dict(self) -> dict:
        """Return safe configuration metadata without ever exposing credentials."""
        return {
            "aiProvider": "gemini" if self.gemini_enabled else "offline",
            "configuredProvider": self.ai_provider,
            "geminiConfigured": bool(self.gemini_api_key),
            "geminiModel": self.gemini_model,
            "geminiTimeoutSeconds": self.gemini_timeout_seconds,
            "stalledDaysThreshold": self.stalled_days_threshold,
        }


def get_settings() -> Settings:
    raw_provider = os.getenv("AI_PROVIDER", "offline").strip().lower()
    ai_provider = raw_provider if raw_provider in ("offline", "gemini") else "offline"

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "").strip() or DEFAULT_GEMINI_MODEL

    try:
        timeout = int(os.getenv("GEMINI_TIMEOUT_SECONDS", "15") or 15)
    except ValueError:
        timeout = 15
    timeout = max(1, min(timeout, 60))

    try:
        stalled_days = int(os.getenv("STALLED_DAYS_THRESHOLD", "7") or 7)
    except ValueError:
        stalled_days = 7
    stalled_days = max(1, min(stalled_days, 90))

    db_path = os.getenv("DATABASE_PATH", str(BASE_DIR / "pharmalead.db")).strip()

    return Settings(
        ai_provider=ai_provider,
        gemini_api_key=api_key,
        gemini_model=model,
        gemini_timeout_seconds=timeout,
        database_path=db_path,
        stalled_days_threshold=stalled_days,
    )
