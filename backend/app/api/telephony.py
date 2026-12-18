import re
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.catalog import LANGUAGE_NAMES
from ..core.config import settings
from ..db import get_db
from ..models.agent import Agent
from ..models.phone_number import PhoneNumber
from ..models.user import User
from ..sarvam_client import SarvamAPIError, create_outbound_call, get_outbound_status
from .deps import get_current_user

router = APIRouter()


def normalize_number(number: str) -> str:
    cleaned = re.sub(r"[^\d+]", "", number or "")
    if cleaned.startswith("+"):
        return cleaned
    if cleaned.startswith("91") and len(cleaned) > 10:
        return "+" + cleaned
    return "+91" + cleaned


class OutboundCallRequest(BaseModel):
    to_number: str
    from_number: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    language_code: Optional[str] = None
    greeting: Optional[str] = None
    customer_name: Optional[str] = None
    custom_context: Optional[Dict[str, Any]] = None


def _parse_agent_pk(value: Optional[str]) -> Optional[int]:
    if not value:
        return None
    raw = str(value)
    if raw.startswith("agent_"):
        raw = raw.split("_", 1)[1]
    try:
        return int(raw)
    except ValueError:
        return None


def compose_instruction(agent: Agent) -> str:
    """Build the instruction passed to the Sarvam app through its variable bridge."""
    parts: list[str] = []
    if agent.system_prompt:
        parts.append(agent.system_prompt.strip())
    if agent.personality:
        parts.append(f"Personality: {agent.personality.strip()}")
    if agent.end_call_rules:
        parts.append(f"End-of-call rules: {agent.end_call_rules.strip()}")
    if agent.fallback_message:
        parts.append(f'If you cannot understand the caller, say: "{agent.fallback_message.strip()}"')
    language = LANGUAGE_NAMES.get(agent.language or "")
    if language:
        parts.append(f"Speak {language} unless the caller switches language.")
    parts.append("This is a live phone call: keep replies short, natural and conversational.")
    return "\n\n".join(parts)


@router.get("/numbers")
async def list_numbers(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(select(PhoneNumber).where(PhoneNumber.client_id == user.client_id).order_by(PhoneNumber.id))
    ).scalars().all()

    numbers = [
        {
            "id": str(p.id),
            "number": p.number,
            "provider": "Sarvam Vobiz",
            "connectionType": "Configured DID",
            "region": "India",
            "assignedAgentId": None,
            "inbound": True,
            "outbound": True,
            "status": "active" if p.is_active else "pending",
            "createdAt": p.created_at.isoformat() if p.created_at else "",
        }
        for p in rows
    ]

    if not numbers and settings.SARVAM_AGENT_PHONE_NUMBER:
        numbers.append(
            {
                "id": "env_default",
                "number": settings.SARVAM_AGENT_PHONE_NUMBER,
                "provider": "Sarvam Vobiz",
                "connectionType": "Sarvam Native DID (environment)",
                "region": "Bangalore",
                "assignedAgentId": None,
                "inbound": True,
                "outbound": True,
                "status": "active",
                "createdAt": "",
            }
        )
    return numbers


@router.post("/outbound-call")
async def trigger_outbound_call(
    req: OutboundCallRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not req.to_number:
        raise HTTPException(status_code=400, detail="Target phone number is required.")

    org = settings.SARVAM_ORG_ID
    workspace = settings.SARVAM_WORKSPACE_ID
    connection_id = settings.SARVAM_CONNECTION_ID
    if not settings.SARVAM_API_KEY:
        raise HTTPException(status_code=500, detail="SARVAM_API_KEY is not configured.")
    if not org or not workspace or org == "demo_org" or workspace == "demo_workspace":
        raise HTTPException(status_code=500, detail="Sarvam organization/workspace IDs are not configured.")
    if not connection_id:
        raise HTTPException(status_code=500, detail="SARVAM_CONNECTION_ID is not configured.")

    to_number = normalize_number(req.to_number)
    from_number = normalize_number(req.from_number or settings.SARVAM_AGENT_PHONE_NUMBER)

    agent: Optional[Agent] = None
    pk = _parse_agent_pk(req.agent_id)
    if pk is not None:
        candidate = await db.get(Agent, pk)
        if candidate and (user.role == "admin" or candidate.client_id == user.client_id):
            agent = candidate

    app_id = (agent.sarvam_app_id if agent and agent.sarvam_app_id else "") or settings.SARVAM_DEFAULT_APP_ID
    if not app_id:
        raise HTTPException(
            status_code=500,
            detail="No Sarvam app is configured. Set SARVAM_DEFAULT_APP_ID or add a Sarvam App ID to the agent.",
        )

    overrides: Dict[str, Any] = {}
    if agent:
        if agent.welcome_message:
            overrides["initial_bot_message"] = agent.welcome_message
        language_name = LANGUAGE_NAMES.get(agent.language or "")
        if language_name:
            overrides["initial_language_name"] = language_name
    if req.greeting:
        overrides["initial_bot_message"] = req.greeting
    if req.language_code and req.language_code in LANGUAGE_NAMES and not overrides.get("initial_language_name"):
        overrides["initial_language_name"] = LANGUAGE_NAMES[req.language_code]

    variables: Dict[str, Any] = {}
    if agent:
        # Only variables that exist on the Sarvam app are accepted by the API.
        variables.update({str(k): v for k, v in (agent.sarvam_variables or {}).items()})
    if req.customer_name and "customer_name" in variables:
        variables["customer_name"] = req.customer_name
    if req.custom_context:
        variables.update({k: v for k, v in req.custom_context.items() if v is not None})
    if agent and agent.sarvam_instruction_variable:
        instruction = compose_instruction(agent)
        if instruction:
            # Overrides any manual mapping for the same key.
            variables[agent.sarvam_instruction_variable] = instruction

    try:
        data = await create_outbound_call(
            to_number=to_number,
            from_number=from_number,
            app_id=app_id,
            app_overrides=overrides,
            agent_variables=variables or None,
        )
    except SarvamAPIError as exc:
        details = None
        if isinstance(exc.payload, dict):
            err = exc.payload.get("error") or {}
            if isinstance(err, dict):
                data = err.get("data") or {}
                if isinstance(data, dict):
                    details = data.get("details")
        raise HTTPException(
            status_code=exc.status_code if 400 <= exc.status_code < 500 else 502,
            detail={
                "error": "Sarvam outbound call failed",
                "message": details or exc.message,
                "sarvam_response": exc.payload,
            },
        )

    attempt_id = data.get("attempt_id") or data.get("outbound_id") or data.get("id") or ""
    return {
        "status": "ringing",
        "session_id": attempt_id,
        "mode": "real_telephony",
        "to_number": to_number,
        "from_number": from_number,
        "agent": {
            "id": str(agent.id) if agent else req.agent_id,
            "name": agent.name if agent else req.agent_name,
            "language": agent.language if agent else req.language_code,
            "app_id": app_id,
        },
        "sarvam_response": data,
        "message": f"Call dispatched. {to_number} should ring from {from_number}.",
    }


@router.get("/call-status/{attempt_id}")
async def call_status(attempt_id: str, _: User = Depends(get_current_user)):
    try:
        return await get_outbound_status(attempt_id)
    except SarvamAPIError as exc:
        return {"attempt_id": attempt_id, "status": "unknown", "sarvam_status": exc.status_code, "detail": exc.message}
