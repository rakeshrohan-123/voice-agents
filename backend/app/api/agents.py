from typing import Optional, Union
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_db
from ..models.agent import Agent
from ..models.user import User
from ..schemas.agent import AgentCreate, AgentModelConfig, AgentInstructions, AgentTelephony, AgentUpdate, AgentOut
from .deps import get_current_user

router = APIRouter()


def _as_int(value: Optional[str]) -> Optional[int]:
    if not value:
        return None
    try:
        return int(str(value).replace("agent_", "")) if str(value).startswith("agent_") else int(value)
    except ValueError:
        return None


def _iso(value) -> str:
    return value.isoformat() if value else ""


def serialize_agent(agent: Agent) -> AgentOut:
    return AgentOut(
        id=str(agent.id),
        name=agent.name,
        description=agent.description or "",
        purpose=agent.purpose or "",
        category=agent.category or "customer-support",
        language=agent.language or "hi-IN",
        status=agent.status or "draft",
        model=AgentModelConfig(
            llm=agent.llm_model or "sarvam-105b-conversations",
            stt=agent.stt_model or "saaras:v4",
            tts=agent.tts_model or "bulbul:v3",
            voice=agent.voice or "priya",
            speed=agent.speed or 1.0,
            temperature=agent.temperature if agent.temperature is not None else 0.4,
        ),
        instructions=AgentInstructions(
            system_prompt=agent.system_prompt or "",
            personality=agent.personality or "",
            welcome_message=agent.welcome_message or "",
            fallback_message=agent.fallback_message or "",
            end_call_rules=agent.end_call_rules or "",
        ),
        knowledge_base_ids=[str(k) for k in (agent.knowledge_base_ids or [])],
        telephony=AgentTelephony(
            mode=agent.telephony_mode or "sarvam",
            phone_number_id=str(agent.phone_number_id) if agent.phone_number_id else None,
            inbound=bool(agent.inbound_enabled),
            outbound=bool(agent.outbound_enabled),
            variables={str(k): str(v) for k, v in (agent.sarvam_variables or {}).items()},
            instruction_variable=agent.sarvam_instruction_variable or "",
        ),
        created_at=_iso(agent.created_at),
        updated_at=_iso(agent.updated_at or agent.created_at),
        total_calls=0,
        success_rate=0,
        avg_duration=0,
        sarvam_app_id=agent.sarvam_app_id or "",
    )


async def get_agent_for_user(db: AsyncSession, user: User, agent_id: Union[str, int]) -> Agent:
    pk = _as_int(str(agent_id))
    agent = await db.get(Agent, pk) if pk is not None else None
    if agent is None or (user.role != "admin" and agent.client_id != user.client_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    return agent


@router.get("", response_model=list[AgentOut])
async def list_agents(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Agent).where(Agent.client_id == user.client_id).order_by(Agent.created_at.desc())
    )
    return [serialize_agent(a) for a in result.scalars().all()]


@router.post("", response_model=AgentOut, status_code=status.HTTP_201_CREATED)
async def create_agent(payload: AgentCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if user.client_id is None:
        raise HTTPException(status_code=400, detail="Your account is not attached to an organization.")
    phone_pk = _as_int(payload.telephony.phone_number_id)
    agent = Agent(
        client_id=user.client_id,
        name=payload.name.strip(),
        description=payload.description,
        purpose=payload.purpose,
        category=payload.category,
        language=payload.language,
        status=payload.status,
        sarvam_app_id=payload.sarvam_app_id,
        llm_model=payload.model.llm,
        stt_model=payload.model.stt,
        tts_model=payload.model.tts,
        voice=payload.model.voice,
        speed=payload.model.speed,
        temperature=payload.model.temperature,
        system_prompt=payload.instructions.system_prompt,
        personality=payload.instructions.personality,
        welcome_message=payload.instructions.welcome_message,
        fallback_message=payload.instructions.fallback_message,
        end_call_rules=payload.instructions.end_call_rules,
        knowledge_base_ids=[int(k) for k in payload.knowledge_base_ids if str(k).isdigit()],
        telephony_mode=payload.telephony.mode,
        phone_number_id=phone_pk,
        inbound_enabled=payload.telephony.inbound,
        outbound_enabled=payload.telephony.outbound,
        sarvam_variables={str(k): str(v) for k, v in payload.telephony.variables.items()},
        sarvam_instruction_variable=payload.telephony.instruction_variable.strip(),
    )
    db.add(agent)
    await db.commit()
    await db.refresh(agent)
    return serialize_agent(agent)


@router.get("/{agent_id}", response_model=AgentOut)
async def get_agent(agent_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return serialize_agent(await get_agent_for_user(db, user, agent_id))


@router.patch("/{agent_id}", response_model=AgentOut)
async def update_agent(agent_id: str, payload: AgentUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    agent = await get_agent_for_user(db, user, agent_id)
    data = payload.model_dump(exclude_unset=True)

    for field in ("name", "description", "purpose", "category", "language", "status", "sarvam_app_id"):
        if field in data and data[field] is not None:
            setattr(agent, field, data[field])

    if payload.model is not None:
        agent.llm_model = payload.model.llm
        agent.stt_model = payload.model.stt
        agent.tts_model = payload.model.tts
        agent.voice = payload.model.voice
        agent.speed = payload.model.speed
        agent.temperature = payload.model.temperature

    if payload.instructions is not None:
        agent.system_prompt = payload.instructions.system_prompt
        agent.personality = payload.instructions.personality
        agent.welcome_message = payload.instructions.welcome_message
        agent.fallback_message = payload.instructions.fallback_message
        agent.end_call_rules = payload.instructions.end_call_rules

    if payload.knowledge_base_ids is not None:
        agent.knowledge_base_ids = [int(k) for k in payload.knowledge_base_ids if str(k).isdigit()]

    if payload.telephony is not None:
        agent.telephony_mode = payload.telephony.mode
        agent.phone_number_id = _as_int(payload.telephony.phone_number_id)
        agent.inbound_enabled = payload.telephony.inbound
        agent.outbound_enabled = payload.telephony.outbound
        agent.sarvam_variables = {str(k): str(v) for k, v in payload.telephony.variables.items()}
        agent.sarvam_instruction_variable = payload.telephony.instruction_variable.strip()

    await db.commit()
    await db.refresh(agent)
    return serialize_agent(agent)


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agent(agent_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    agent = await get_agent_for_user(db, user, agent_id)
    await db.delete(agent)
    await db.commit()
