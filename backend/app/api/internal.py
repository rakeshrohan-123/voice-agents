"""Internal endpoints used by the Vayu voice runtime (Pipecat service).

Authenticated with a service token, not a user JWT.
"""
import json
from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import settings
from ..db import get_db
from ..models.agent import Agent
from ..models.call import Call
from ..services.retrieval import retrieve

router = APIRouter()


def require_service_token(x_vayu_service_token: str = Header(default="")) -> None:
    if not settings.VOICE_RUNTIME_TOKEN or x_vayu_service_token != settings.VOICE_RUNTIME_TOKEN:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid voice runtime token")


def _agent_pk(agent_id: str) -> int:
    raw = str(agent_id)
    if raw.startswith("agent_"):
        raw = raw.split("_", 1)[1]
    try:
        return int(raw)
    except ValueError:
        raise HTTPException(status_code=404, detail="Agent not found")


@router.get("/agents/{agent_id}/runtime", dependencies=[Depends(require_service_token)])
async def agent_runtime(agent_id: str, db: AsyncSession = Depends(get_db)):
    agent = await db.get(Agent, _agent_pk(agent_id))
    if agent is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return {
        "id": str(agent.id),
        "clientId": agent.client_id,
        "name": agent.name,
        "language": agent.language or "hi-IN",
        "voice": agent.voice or "priya",
        "speed": agent.speed or 1.0,
        "temperature": agent.temperature if agent.temperature is not None else 0.4,
        "llmModel": agent.llm_model or "sarvam-105b-conversations",
        "sttModel": agent.stt_model or "saaras:v4",
        "ttsModel": agent.tts_model or "bulbul:v3",
        "systemPrompt": agent.system_prompt or "",
        "personality": agent.personality or "",
        "welcomeMessage": agent.welcome_message or "",
        "fallbackMessage": agent.fallback_message or "",
        "endCallRules": agent.end_call_rules or "",
        "knowledgeBaseIds": [str(k) for k in (agent.knowledge_base_ids or [])],
        "status": agent.status,
    }


class RetrievalRequest(BaseModel):
    knowledgeBaseIds: list[str] = []
    query: str
    topK: int = 5


@router.post("/retrieval", dependencies=[Depends(require_service_token)])
async def runtime_retrieval(payload: RetrievalRequest, db: AsyncSession = Depends(get_db)):
    ids: list[int] = []
    for raw in payload.knowledgeBaseIds:
        try:
            ids.append(int(str(raw).replace("kb_", "")))
        except ValueError:
            continue
    results = await retrieve(db, ids, payload.query, max(1, min(10, payload.topK)))
    return {
        "results": [
            {
                "chunkId": str(r["id"]),
                "documentName": r.get("documentName", ""),
                "content": r["content"],
                "score": float(r.get("score", 0)),
            }
            for r in results
        ]
    }


class TranscriptTurn(BaseModel):
    role: str
    text: str


class InteractionIn(BaseModel):
    agentId: str
    callSid: str
    direction: str = "inbound"
    fromNumber: str = ""
    toNumber: str = ""
    durationSeconds: int = 0
    status: str = "completed"
    transcript: list[dict[str, Any]] = []
    provider: str = "vayu-runtime"


@router.post("/interactions", dependencies=[Depends(require_service_token)])
async def log_interaction(payload: InteractionIn, db: AsyncSession = Depends(get_db)):
    agent = await db.get(Agent, _agent_pk(payload.agentId))
    if agent is None:
        raise HTTPException(status_code=404, detail="Agent not found")

    interaction_id = f"vayu:{payload.callSid}"
    transcript_json = json.dumps(payload.transcript, ensure_ascii=False)

    existing = (
        await db.execute(select(Call).where(Call.interaction_id == interaction_id))
    ).scalar_one_or_none()
    if existing:
        existing.duration_seconds = max(0, payload.durationSeconds)
        existing.status = payload.status
        existing.transcript = transcript_json
        await db.commit()
        return {"id": str(existing.id), "interactionId": interaction_id, "updated": True}

    call = Call(
        client_id=agent.client_id,
        agent_id=agent.id,
        interaction_id=interaction_id,
        direction=payload.direction,
        from_number=payload.fromNumber or "",
        to_number=payload.toNumber or "",
        duration_seconds=max(0, payload.durationSeconds),
        status=payload.status,
        transcript=transcript_json,
        recording_available=False,
        raw_payload=json.dumps({"provider": payload.provider, "loggedAt": datetime.utcnow().isoformat()}),
    )
    db.add(call)
    await db.commit()
    await db.refresh(call)
    return {"id": str(call.id), "interactionId": interaction_id}
