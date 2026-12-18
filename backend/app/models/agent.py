from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text, func
from sqlalchemy.orm import relationship
from .base import Base


class Agent(Base):
    __tablename__ = "agents"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, default="")
    purpose = Column(Text, default="")
    category = Column(String, default="customer-support")
    language = Column(String, default="hi-IN")
    status = Column(String, default="draft")  # draft | active | paused | failed

    # Sarvam voice-agent linkage
    sarvam_app_id = Column(String, nullable=True, default="")

    # Model stack
    llm_model = Column(String, default="sarvam-105b-conversations")
    stt_model = Column(String, default="saaras:v4")
    tts_model = Column(String, default="bulbul:v3")
    voice = Column(String, default="priya")
    speed = Column(Float, default=1.0)
    temperature = Column(Float, default=0.4)

    # Instructions
    system_prompt = Column(Text, default="")
    personality = Column(Text, default="")
    welcome_message = Column(Text, default="")
    fallback_message = Column(Text, default="")
    end_call_rules = Column(Text, default="")

    # Knowledge bases (list of integer IDs)
    knowledge_base_ids = Column(JSON, default=list)

    # Telephony
    telephony_mode = Column(String, default="sarvam")
    phone_number_id = Column(Integer, ForeignKey("phone_numbers.id"), nullable=True)
    inbound_enabled = Column(Boolean, default=True)
    outbound_enabled = Column(Boolean, default=True)
    # Key/value pairs that must exist as variables on the Sarvam app.
    sarvam_variables = Column(JSON, default=dict)
    # Sarvam app variable that receives the Vayu agent instruction.
    sarvam_instruction_variable = Column(String, default="")

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    client = relationship("Client", back_populates="agents")
    calls = relationship("Call", back_populates="agent")
