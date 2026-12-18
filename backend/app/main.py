import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import agents, analytics, auth, internal, knowledge, telephony, voice
from .core.config import settings
from .db import init_db

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("vayu")


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    yield


app = FastAPI(title="Vayu Voice.ai API", version="0.2.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(agents.router, prefix="/api/agents", tags=["agents"])
app.include_router(knowledge.router, prefix="/api/knowledge", tags=["knowledge"])
app.include_router(voice.router, prefix="/api/voice", tags=["voice"])
app.include_router(telephony.router, prefix="/api/telephony", tags=["telephony"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])
app.include_router(internal.router, prefix="/api/internal", tags=["internal"])


@app.get("/")
async def root():
    return {
        "status": "online",
        "platform": "Vayu Voice.ai",
        "version": "0.2.0",
        "sarvam_api_key_configured": bool(settings.SARVAM_API_KEY),
        "sarvam_tts_key_configured": bool(settings.SARVAM_TTS_KEY),
        "sarvam_app_configured": bool(settings.SARVAM_DEFAULT_APP_ID),
        "telephony_connection_configured": bool(settings.SARVAM_CONNECTION_ID),
        "razorpay_configured": bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET),
    }


@app.get("/health")
async def health():
    return {"status": "ok"}
