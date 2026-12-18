from typing import Optional, Union
from pydantic import Field, field_validator

from .common import CamelModel

ALLOWED_STATUS = {"draft", "active", "paused", "failed"}


class AgentModelConfig(CamelModel):
    llm: str = "sarvam-105b-conversations"
    stt: str = "saaras:v4"
    tts: str = "bulbul:v3"
    voice: str = "priya"
    speed: float = Field(default=1.0, ge=0.5, le=2.0)
    temperature: float = Field(default=0.4, ge=0.0, le=2.0)


class AgentInstructions(CamelModel):
    system_prompt: str = ""
    personality: str = ""
    welcome_message: str = ""
    fallback_message: str = ""
    end_call_rules: str = ""


class AgentTelephony(CamelModel):
    mode: str = "sarvam"
    phone_number_id: Optional[str] = None
    inbound: bool = True
    outbound: bool = True
    variables: dict[str, str] = {}
    instruction_variable: str = ""


class AgentCreate(CamelModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=2000)
    purpose: str = Field(default="", max_length=2000)
    category: str = "customer-support"
    language: str = "hi-IN"
    status: str = "draft"
    model: AgentModelConfig = AgentModelConfig()
    instructions: AgentInstructions = AgentInstructions()
    knowledge_base_ids: list[str] = []
    telephony: AgentTelephony = AgentTelephony()
    sarvam_app_id: str = ""

    @field_validator("status")
    @classmethod
    def _status(cls, value: str) -> str:
        if value not in ALLOWED_STATUS:
            raise ValueError(f"status must be one of {sorted(ALLOWED_STATUS)}")
        return value


class AgentUpdate(CamelModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = None
    purpose: Optional[str] = None
    category: Optional[str] = None
    language: Optional[str] = None
    status: Optional[str] = None
    model: Optional[AgentModelConfig] = None
    instructions: Optional[AgentInstructions] = None
    knowledge_base_ids: Optional[list[str]] = None
    telephony: Optional[AgentTelephony] = None
    sarvam_app_id: Optional[str] = None

    @field_validator("status")
    @classmethod
    def _status(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and value not in ALLOWED_STATUS:
            raise ValueError(f"status must be one of {sorted(ALLOWED_STATUS)}")
        return value


class AgentOut(CamelModel):
    id: str
    name: str
    description: str
    purpose: str
    category: str
    language: str
    status: str
    model: AgentModelConfig
    instructions: AgentInstructions
    knowledge_base_ids: list[str]
    telephony: AgentTelephony
    created_at: str
    updated_at: str
    total_calls: int = 0
    success_rate: int = 0
    avg_duration: int = 0
    sarvam_app_id: str = ""
