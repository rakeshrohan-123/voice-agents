from typing import Optional, Union
from pydantic import BaseModel, EmailStr, Field
from .common import CamelModel


class SignupRequest(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    company: str = Field(min_length=1, max_length=160)
    phone: str = Field(default="", max_length=20)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(CamelModel):
    id: str
    name: str
    email: str
    company: str
    phone: str
    role: str  # admin | user
    plan: str
    calls_used: int
    calls_limit: int
    minutes_used: int
    minutes_limit: int
    credits: int
    joined_at: str


class TokenResponse(BaseModel):
    """Kept in snake_case: the client reads `access_token` / `token_type`."""

    access_token: str
    token_type: str = "bearer"
    user: Optional[UserOut] = None


class ChangePasswordRequest(CamelModel):
    old_password: str
    new_password: str = Field(min_length=8, max_length=128)
