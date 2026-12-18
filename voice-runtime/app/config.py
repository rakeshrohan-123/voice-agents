"""Environment configuration for the Vayu voice runtime."""
import os

from dotenv import load_dotenv

load_dotenv()


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


SARVAM_API_KEY = _env("SARVAM_API_KEY")
# Key for the Speech/Text model APIs (STT, LLM, TTS). Falls back to the main key.
SARVAM_MODEL_API_KEY = _env("SARVAM_MODEL_API_KEY") or SARVAM_API_KEY
VAYU_API_URL = _env("VAYU_API_URL", "http://localhost:8000/api")
VAYU_SERVICE_TOKEN = _env("VAYU_SERVICE_TOKEN", "dev-runtime-token")

TWILIO_ACCOUNT_SID = _env("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = _env("TWILIO_AUTH_TOKEN")

DEFAULT_AGENT_ID = _env("DEFAULT_AGENT_ID")
PUBLIC_BASE_URL = _env("PUBLIC_BASE_URL")

HOST = _env("HOST", "0.0.0.0")
PORT = int(_env("PORT", "8765"))
