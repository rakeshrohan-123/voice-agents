from typing import Optional, Union
import time

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.catalog import CATALOG, LLM_MODELS, TTS_MODELS, VOICES
from ..db import get_db
from ..models.agent import Agent
from ..models.user import User
from ..sarvam_client import (
    SarvamAPIError,
    chat_completion,
    speech_to_text,
    text_to_speech,
)
from ..schemas.voice import ChatRequest, ChatResponse, STTResponse, TTSRequest, TTSResponse
from ..services.rag import build_context
from ..services.retrieval import retrieve
from .deps import get_current_user

router = APIRouter()

DEFAULT_PROMPT = (
    "You are a helpful, concise voice assistant for an enterprise customer. "
    "Speak naturally in short sentences, confirm details before acting, and escalate when unsure."
)

VALID_LLM = {m["id"] for m in LLM_MODELS}
VALID_TTS = {m["id"] for m in TTS_MODELS}
VALID_VOICES = {v["id"] for v in VOICES}


def resolve_llm(agent: Optional[Agent]) -> Optional[str]:
    """Ignore retired/invalid model ids stored on old agents and use the platform default."""
    if agent and agent.llm_model in VALID_LLM:
        return agent.llm_model
    return None


def resolve_tts(agent: Optional[Agent]) -> tuple[Optional[str], str]:
    model = agent.tts_model if agent and agent.tts_model in VALID_TTS else None
    voice = agent.voice if agent and agent.voice in VALID_VOICES else "priya"
    return model, voice


def _as_int(value: Optional[str]) -> Optional[int]:
    if not value:
        return None
    raw = str(value)
    if raw.startswith("agent_"):
        raw = raw.split("_", 1)[1]
    try:
        return int(raw)
    except ValueError:
        return None


@router.get("/models")
async def list_models(_: User = Depends(get_current_user)) -> dict:
    return CATALOG


@router.post("/tts", response_model=TTSResponse)
async def generate_tts(req: TTSRequest, _: User = Depends(get_current_user)) -> TTSResponse:
    try:
        data = await text_to_speech(
            text=req.text,
            language_code=req.language_code,
            speaker=req.speaker,
            pace=req.pace,
            model=req.model,
        )
    except SarvamAPIError as exc:
        return TTSResponse(status=f"error_{exc.status_code}", detail=exc.message)
    audios = data.get("audios") or []
    return TTSResponse(
        audio_base64=audios[0] if audios else None,
        status="success" if audios else "empty",
        request_id=data.get("request_id"),
    )


@router.post("/stt", response_model=STTResponse)
async def transcribe(
    file: UploadFile = File(...),
    language_code: str = Form("unknown"),
    mode: str = Form("transcribe"),
    model: str = Form(""),
    _: User = Depends(get_current_user),
) -> STTResponse:
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="No audio was received.")
    try:
        result = await speech_to_text(
            data,
            filename=file.filename or "audio.wav",
            content_type=file.content_type or "audio/wav",
            language_code=language_code,
            mode=mode,
            model=model or None,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail=exc.message)
    return STTResponse(
        transcript=result.get("transcript", ""),
        language_code=result.get("language_code"),
        request_id=result.get("request_id"),
    )


@router.post("/chat", response_model=ChatResponse)
async def playground_chat(
    req: ChatRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatResponse:
    started = time.perf_counter()

    agent: Optional[Agent] = None
    pk = _as_int(req.agent_id)
    if pk is not None:
        candidate = await db.get(Agent, pk)
        if candidate and (user.role == "admin" or candidate.client_id == user.client_id):
            agent = candidate

    language = req.language or (agent.language if agent else "hi-IN")
    llm_model = resolve_llm(agent)
    tts_model, speaker = resolve_tts(agent)

    system_parts: list[str] = []
    system_parts.append(agent.system_prompt if agent and agent.system_prompt else DEFAULT_PROMPT)
    if agent and agent.personality:
        system_parts.append(f"Personality: {agent.personality}")
    if agent and agent.end_call_rules:
        system_parts.append(f"End-of-call rules: {agent.end_call_rules}")
    if agent and agent.fallback_message:
        system_parts.append(f"If you cannot understand the caller, say something like: {agent.fallback_message}")
    system_parts.append(
        "Your reply will be spoken aloud. Keep it short, avoid markdown, lists and emoji, "
        "and use the caller's language when possible."
    )

    sources: list[str] = []
    kb_ids = [int(k) for k in (agent.knowledge_base_ids or [])] if agent else []
    if kb_ids:
        results = await retrieve(db, kb_ids, req.message, top_k=5)
        if results:
            system_parts.append("Use the following knowledge when it is relevant:\n\n" + build_context(results))
            sources = sorted({str(r.get("documentName", "")) for r in results if r.get("documentName")})

    messages: list[dict] = [{"role": "system", "content": "\n\n".join(system_parts)}]
    for turn in req.history[-12:]:
        if turn.role in ("user", "assistant") and turn.content.strip():
            messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": req.message})

    try:
        completion = await chat_completion(
            messages,
            model=llm_model,
            temperature=agent.temperature if agent else 0.4,
            max_tokens=600,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail=f"Sarvam chat failed: {exc.message}")

    try:
        reply = str(completion["choices"][0]["message"]["content"] or "").strip()
    except (KeyError, IndexError, TypeError):
        raise HTTPException(status_code=502, detail="Sarvam returned an unexpected chat response.")
    if not reply:
        reply = agent.fallback_message if agent and agent.fallback_message else "I'm sorry, could you repeat that?"

    audio: Optional[str] = None
    tts_status = "skipped"
    if req.with_audio:
        try:
            tts = await text_to_speech(
                reply,
                language_code=language,
                speaker=speaker,
                pace=agent.speed if agent else 1.0,
                model=tts_model,
            )
            audios = tts.get("audios") or []
            audio = audios[0] if audios else None
            tts_status = "success" if audio else "empty"
        except SarvamAPIError as exc:
            tts_status = f"error: {exc.message[:140]}"

    return ChatResponse(
        reply=reply,
        language=language,
        speaker=speaker,
        audio_base64=audio,
        tts_status=tts_status,
        sources=sources,
        latency_ms=int((time.perf_counter() - started) * 1000),
    )
