from dataclasses import dataclass
import os
from pathlib import Path
import secrets
from typing import Tuple
from dotenv import load_dotenv

_EPHEMERAL_AUTH_SECRET = secrets.token_hex(32)

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent

# Load backend/.env first if present, then root .env without overriding already-set env vars
if (BASE_DIR / ".env").exists():
    load_dotenv(BASE_DIR / ".env", override=False)
if (ROOT_DIR / ".env").exists():
    load_dotenv(ROOT_DIR / ".env", override=False)

DEFAULT_OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
DEFAULT_OPENROUTER_MODEL = "openrouter/free"
DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
DEFAULT_OPENAI_MODEL = "gpt-4o-mini"
DEFAULT_OLLAMA_BASE_URL = "http://127.0.0.1:11434"
DEFAULT_OLLAMA_MODEL = "qwen2.5:1.5b"


@dataclass(frozen=True)
class Settings:
    ai_provider: str
    openrouter_api_key: str
    openrouter_base_url: str
    openrouter_model: str
    openrouter_timeout_seconds: int
    gemini_api_key: str
    gemini_model: str
    gemini_timeout_seconds: int
    openai_api_key: str
    openai_model: str
    openai_timeout_seconds: int
    ollama_base_url: str
    ollama_model: str
    ollama_timeout_seconds: int
    database_url: str
    database_url_unpooled: str
    db_provider: str
    database_path: str
    stalled_days_threshold: int
    executive_email: str
    executive_password: str
    auth_secret: str
    enable_demo_login: bool
    cors_origins: Tuple[str, ...]

    @property
    def openrouter_enabled(self) -> bool:
        return self.ai_provider == "openrouter" and bool(self.openrouter_api_key)

    @property
    def gemini_enabled(self) -> bool:
        return self.ai_provider == "gemini" and bool(self.gemini_api_key)

    @property
    def openai_enabled(self) -> bool:
        return self.ai_provider == "openai" and bool(self.openai_api_key)

    @property
    def ollama_enabled(self) -> bool:
        return self.ai_provider == "ollama"

    @property
    def postgres_enabled(self) -> bool:
        if self.db_provider == "sqlite":
            return False
        return bool(self.database_url or self.database_url_unpooled)

    def to_public_dict(self) -> dict:
        """Return safe configuration metadata without ever exposing credentials."""
        active_provider = (
            "openrouter"
            if self.openrouter_enabled
            else "gemini"
            if self.gemini_enabled
            else "openai"
            if self.openai_enabled
            else "ollama"
            if self.ollama_enabled
            else "offline"
        )
        return {
            "aiProvider": active_provider,
            "configuredProvider": self.ai_provider,
            "dbProvider": "postgresql" if self.postgres_enabled else "sqlite",
            "openrouterConfigured": bool(self.openrouter_api_key),
            "openrouterModel": self.openrouter_model,
            "openrouterTimeoutSeconds": self.openrouter_timeout_seconds,
            "geminiConfigured": bool(self.gemini_api_key),
            "geminiModel": self.gemini_model,
            "geminiTimeoutSeconds": self.gemini_timeout_seconds,
            "openaiConfigured": bool(self.openai_api_key),
            "openaiModel": self.openai_model,
            "ollamaModel": self.ollama_model,
            "ollamaTimeoutSeconds": self.ollama_timeout_seconds,
            "stalledDaysThreshold": self.stalled_days_threshold,
            "enableDemoLogin": self.enable_demo_login,
        }


def get_settings() -> Settings:
    openrouter_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    default_provider = "openrouter" if openrouter_key else "offline"
    raw_provider = os.getenv("AI_PROVIDER", default_provider).strip().lower()
    ai_provider = (
        raw_provider
        if raw_provider in ("offline", "openrouter", "gemini", "openai", "ollama")
        else default_provider
    )

    openrouter_url = (
        os.getenv("OPENROUTER_BASE_URL", DEFAULT_OPENROUTER_BASE_URL).strip().rstrip("/")
        or DEFAULT_OPENROUTER_BASE_URL
    )
    openrouter_model = os.getenv("OPENROUTER_MODEL", "").strip() or DEFAULT_OPENROUTER_MODEL
    try:
        openrouter_timeout = int(os.getenv("OPENROUTER_TIMEOUT_SECONDS", "20") or 20)
    except ValueError:
        openrouter_timeout = 20
    openrouter_timeout = max(1, min(openrouter_timeout, 60))

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "").strip() or DEFAULT_GEMINI_MODEL

    try:
        timeout = int(os.getenv("GEMINI_TIMEOUT_SECONDS", "15") or 15)
    except ValueError:
        timeout = 15
    timeout = max(1, min(timeout, 60))

    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    openai_model = os.getenv("OPENAI_MODEL", "").strip() or DEFAULT_OPENAI_MODEL
    try:
        openai_timeout = int(os.getenv("OPENAI_TIMEOUT_SECONDS", "15") or 15)
    except ValueError:
        openai_timeout = 15
    openai_timeout = max(1, min(openai_timeout, 60))

    ollama_url = (
        os.getenv("OLLAMA_BASE_URL", DEFAULT_OLLAMA_BASE_URL).strip().rstrip("/")
        or DEFAULT_OLLAMA_BASE_URL
    )
    ollama_model = os.getenv("OLLAMA_MODEL", "").strip() or DEFAULT_OLLAMA_MODEL
    try:
        ollama_timeout = int(os.getenv("OLLAMA_TIMEOUT_SECONDS", "15") or 15)
    except ValueError:
        ollama_timeout = 15
    ollama_timeout = max(1, min(ollama_timeout, 120))

    try:
        stalled_days = int(os.getenv("STALLED_DAYS_THRESHOLD", "7") or 7)
    except ValueError:
        stalled_days = 7
    stalled_days = max(1, min(stalled_days, 90))

    database_url = os.getenv("DATABASE_URL", "").strip()
    database_url_unpooled = os.getenv("DATABASE_URL_UNPOOLED", "").strip()
    raw_db_provider = os.getenv("DB_PROVIDER", "auto").strip().lower()
    db_provider = raw_db_provider if raw_db_provider in ("auto", "postgresql", "sqlite") else "auto"
    db_path = os.getenv("DATABASE_PATH", str(BASE_DIR / "pharmalead.db")).strip()
    executive_email = os.getenv("EXECUTIVE_EMAIL", "executive@aetherisbiopharma.com").strip().lower()
    executive_password = os.getenv("EXECUTIVE_PASSWORD", "Aetheris@2026")
    auth_secret = os.getenv("AUTH_SECRET", "").strip() or _EPHEMERAL_AUTH_SECRET
    enable_demo_login = os.getenv("ENABLE_DEMO_LOGIN", "false").strip().lower() in ("1", "true", "yes")
    raw_cors = (
        os.getenv("CORS_ORIGINS", "").strip()
        or "http://localhost:5173,http://127.0.0.1:5173,https://plasma-lead-ai-eajs.vercel.app"
    )
    parsed_origins = [o.strip().rstrip("/") for o in raw_cors.split(",") if o.strip()]
    if "https://plasma-lead-ai-eajs.vercel.app" not in parsed_origins:
        parsed_origins.append("https://plasma-lead-ai-eajs.vercel.app")
    cors_origins = tuple(dict.fromkeys(parsed_origins))

    return Settings(
        ai_provider=ai_provider,
        openrouter_api_key=openrouter_key,
        openrouter_base_url=openrouter_url,
        openrouter_model=openrouter_model,
        openrouter_timeout_seconds=openrouter_timeout,
        gemini_api_key=api_key,
        gemini_model=model,
        gemini_timeout_seconds=timeout,
        openai_api_key=openai_key,
        openai_model=openai_model,
        openai_timeout_seconds=openai_timeout,
        ollama_base_url=ollama_url,
        ollama_model=ollama_model,
        ollama_timeout_seconds=ollama_timeout,
        database_url=database_url,
        database_url_unpooled=database_url_unpooled,
        db_provider=db_provider,
        database_path=db_path,
        stalled_days_threshold=stalled_days,
        executive_email=executive_email,
        executive_password=executive_password,
        auth_secret=auth_secret,
        enable_demo_login=enable_demo_login,
        cors_origins=cors_origins,
    )
