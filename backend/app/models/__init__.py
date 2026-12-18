"""Import every model so Base.metadata is complete for create_all."""

from .base import Base
from .client import Client
from .user import User
from .agent import Agent
from .call import Call
from .phone_number import PhoneNumber
from .plan import Plan
from .subscription import Subscription
from .knowledge import KnowledgeBase, KnowledgeChunk, KnowledgeDocument

__all__ = [
    "Base",
    "Client",
    "User",
    "Agent",
    "Call",
    "PhoneNumber",
    "Plan",
    "Subscription",
    "KnowledgeBase",
    "KnowledgeDocument",
    "KnowledgeChunk",
]
