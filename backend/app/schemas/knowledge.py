from typing import Optional, Union
from pydantic import Field

from .common import CamelModel


class KnowledgeDocumentOut(CamelModel):
    id: str
    name: str
    type: str
    size_kb: int
    uploaded_at: str
    status: str
    embedding_status: str
    chunks: int
    tokens: int


class KnowledgeBaseOut(CamelModel):
    id: str
    name: str
    description: str
    documents: list[KnowledgeDocumentOut]
    agent_ids: list[str]
    updated_at: str


class KnowledgeBaseCreate(CamelModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=4000)


class KnowledgeBaseUpdate(CamelModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=4000)


class KnowledgeQuery(CamelModel):
    query: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)


class UrlIngest(CamelModel):
    url: str = Field(min_length=4, max_length=2000)


class KnowledgeQueryResult(CamelModel):
    chunk_id: str
    document_name: str
    content: str
    score: float


class KnowledgeQueryResponse(CamelModel):
    query: str
    results: list[KnowledgeQueryResult]
