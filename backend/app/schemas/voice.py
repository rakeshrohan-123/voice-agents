from typing import Optional

from pydantic import BaseModel, Field

from .common import CamelModel


class TTSRequest(CamelModel):
    text: str = Field(min_length=1, max_length=2500)
    language_code: str = "hi-IN"
    speaker: str = "priya"
    pace: float = Field(default=1.0, ge=0.5, le=2.0)
    model: str = ""


class TTSResponse(BaseModel):
    """snake_case on purpose – the console reads these field names."""

    audio_base64: Optional[str] = None
    status: str
    request_id: str = ""
    detail: str = ""


class ChatHistoryItem(CamelModel):
    role: str
    content: str


class ChatRequest(CamelModel):
    agent_id: str = ""
    message: str = Field(min_length=1, max_length=8000)
    language: str = ""
    history: list[ChatHistoryItem] = []
    with_audio: bool = True


class ChatResponse(BaseModel):
    reply: str
    language: str
    speaker: str
    audio_base64: Optional[str] = None
    tts_status: str = "skipped"
    sources: list[str] = []
    latency_ms: int = 0


class STTResponse(BaseModel):
    transcript: str
    language_code: str = ""
    request_id: str = ""
