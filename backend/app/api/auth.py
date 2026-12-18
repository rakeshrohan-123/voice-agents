from typing import Optional, Union
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.config import settings
from ..core.security import create_access_token, hash_password, verify_password
from ..db import get_db
from ..models.agent import Agent
from ..models.client import Client
from ..models.user import User
from ..schemas.auth import ChangePasswordRequest, LoginRequest, SignupRequest, TokenResponse, UserOut
from .deps import get_current_user, require_admin

router = APIRouter()


def serialize_user(user: User, company: Optional[str] = None) -> UserOut:
    org = company or (user.client.name if user.client else "My Organization")
    return UserOut(
        id=str(user.id),
        name=user.name or user.email.split("@")[0],
        email=user.email,
        company=org,
        phone=user.phone or "",
        role="admin" if user.role == "admin" else "user",
        plan="trial",
        calls_used=0,
        calls_limit=100,
        minutes_used=0,
        minutes_limit=60,
        credits=60,
        joined_at=(user.created_at or datetime.utcnow()).isoformat(),
    )


def issue_token(user: User) -> str:
    return create_access_token({"sub": str(user.id), "role": user.role, "client_id": user.client_id})


@router.post("/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def signup(payload: SignupRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    email = payload.email.lower()
    existing = await db.scalar(select(User).where(User.email == email))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    client = Client(name=payload.company)
    db.add(client)
    await db.flush()

    role = "admin" if payload.email.lower() in settings.admin_emails else "user"
    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        role=role,
        client_id=client.id,
    )
    user.client = client
    db.add(user)
    await db.commit()
    await db.refresh(user)

    return TokenResponse(access_token=issue_token(user), user=serialize_user(user))


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    result = await db.execute(
        select(User).options(selectinload(User.client)).where(User.email == payload.email.lower())
    )
    user = result.scalar_one_or_none()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account is suspended. Contact your administrator.")
    return TokenResponse(access_token=issue_token(user), user=serialize_user(user))


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)) -> UserOut:
    return serialize_user(user)


@router.post("/change-password")
async def change_password(
    payload: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not verify_password(payload.old_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    user.password_hash = hash_password(payload.new_password)
    await db.commit()
    return {"status": "ok", "message": "Password updated."}


@router.get("/users")
async def list_users(_: User = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> list[dict]:
    result = await db.execute(
        select(User, func.count(Agent.id))
        .options(selectinload(User.client))
        .outerjoin(Agent, Agent.client_id == User.client_id)
        .group_by(User.id)
        .order_by(User.id)
    )
    rows = result.all()
    return [
        {
            **serialize_user(u).model_dump(by_alias=True),
            "agentCount": int(agent_count or 0),
            "isActive": bool(u.is_active),
            "createdAt": (u.created_at or datetime.utcnow()).isoformat(),
        }
        for u, agent_count in rows
    ]
