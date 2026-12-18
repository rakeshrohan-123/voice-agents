"""Shared retrieval across one or more knowledge bases."""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.knowledge import KnowledgeChunk, KnowledgeDocument
from .rag import rank_chunks


async def retrieve(db: AsyncSession, knowledge_base_ids: list[int], query: str, top_k: int = 5) -> list[dict]:
    if not knowledge_base_ids:
        return []
    rows = await db.execute(
        select(KnowledgeChunk.id, KnowledgeChunk.content, KnowledgeDocument.name)
        .join(KnowledgeDocument, KnowledgeDocument.id == KnowledgeChunk.document_id)
        .where(KnowledgeChunk.knowledge_base_id.in_(knowledge_base_ids))
    )
    chunks = [
        {"id": str(row[0]), "content": row[1], "documentName": row[2]}
        for row in rows.all()
        if row[1]
    ]
    return rank_chunks(query, chunks, top_k)
