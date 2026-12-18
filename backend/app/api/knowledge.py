import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.config import settings
from ..db import get_db
from ..models.agent import Agent
from ..models.knowledge import KnowledgeBase, KnowledgeChunk, KnowledgeDocument
from ..models.user import User
from ..schemas.knowledge import (
    KnowledgeBaseCreate,
    KnowledgeBaseOut,
    KnowledgeBaseUpdate,
    KnowledgeDocumentOut,
    KnowledgeQuery,
    KnowledgeQueryResponse,
    KnowledgeQueryResult,
    UrlIngest,
)
from ..services.ingest import IngestError, chunk_text, estimate_tokens, extract_text, fetch_url_text
from ..services.retrieval import retrieve
from .deps import get_current_user

router = APIRouter()


def _iso(value) -> str:
    return value.isoformat() if value else ""


def serialize_document(doc: KnowledgeDocument) -> KnowledgeDocumentOut:
    return KnowledgeDocumentOut(
        id=str(doc.id),
        name=doc.name,
        type=doc.file_type,
        size_kb=doc.size_kb or 0,
        uploaded_at=_iso(doc.created_at),
        status=doc.status,
        embedding_status=doc.embedding_status,
        chunks=doc.chunks_count or 0,
        tokens=doc.tokens or 0,
    )


def serialize_kb(kb: KnowledgeBase, agent_ids: list[str]) -> KnowledgeBaseOut:
    return KnowledgeBaseOut(
        id=str(kb.id),
        name=kb.name,
        description=kb.description or "",
        documents=[serialize_document(d) for d in sorted(kb.documents, key=lambda d: d.id, reverse=True)],
        agent_ids=agent_ids,
        updated_at=_iso(kb.updated_at or kb.created_at),
    )


async def _agent_links(db: AsyncSession, user: User) -> dict[int, list[str]]:
    agents = (await db.execute(select(Agent).where(Agent.client_id == user.client_id))).scalars().all()
    links: dict[int, list[str]] = {}
    for agent in agents:
        for kb_id in agent.knowledge_base_ids or []:
            links.setdefault(int(kb_id), []).append(str(agent.id))
    return links


async def get_kb_for_user(db: AsyncSession, user: User, kb_id: str) -> KnowledgeBase:
    try:
        pk = int(str(kb_id).replace("kb_", ""))
    except ValueError:
        raise HTTPException(status_code=404, detail="Knowledge base not found")
    result = await db.execute(
        select(KnowledgeBase).options(selectinload(KnowledgeBase.documents)).where(KnowledgeBase.id == pk)
    )
    kb = result.scalar_one_or_none()
    if kb is None or (user.role != "admin" and kb.client_id != user.client_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge base not found")
    return kb


@router.get("", response_model=list[KnowledgeBaseOut])
async def list_knowledge_bases(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(KnowledgeBase)
        .options(selectinload(KnowledgeBase.documents))
        .where(KnowledgeBase.client_id == user.client_id)
        .order_by(KnowledgeBase.updated_at.desc())
    )
    links = await _agent_links(db, user)
    return [serialize_kb(kb, links.get(kb.id, [])) for kb in result.scalars().all()]


@router.post("", response_model=KnowledgeBaseOut, status_code=status.HTTP_201_CREATED)
async def create_knowledge_base(payload: KnowledgeBaseCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if user.client_id is None:
        raise HTTPException(status_code=400, detail="Your account is not attached to an organization.")
    kb = KnowledgeBase(client_id=user.client_id, name=payload.name.strip(), description=payload.description)
    db.add(kb)
    await db.commit()
    result = await db.execute(
        select(KnowledgeBase).options(selectinload(KnowledgeBase.documents)).where(KnowledgeBase.id == kb.id)
    )
    kb = result.scalar_one()
    return serialize_kb(kb, [])


@router.patch("/{kb_id}", response_model=KnowledgeBaseOut)
async def update_knowledge_base(kb_id: str, payload: KnowledgeBaseUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    kb = await get_kb_for_user(db, user, kb_id)
    if payload.name is not None:
        kb.name = payload.name.strip()
    if payload.description is not None:
        kb.description = payload.description
    await db.commit()
    links = await _agent_links(db, user)
    return serialize_kb(kb, links.get(kb.id, []))


@router.delete("/{kb_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_knowledge_base(kb_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    kb = await get_kb_for_user(db, user, kb_id)
    links = await _agent_links(db, user)
    if links.get(kb.id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This knowledge base is attached to an agent. Detach it before deleting.",
        )
    await db.delete(kb)
    await db.commit()


@router.post("/{kb_id}/documents", response_model=KnowledgeDocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    kb_id: str,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    kb = await get_kb_for_user(db, user, kb_id)
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(data) > settings.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"Files must be under {settings.MAX_UPLOAD_MB} MB.")

    filename = Path(file.filename or "document.txt").name
    ext = Path(filename).suffix.lower().lstrip(".")
    folder = Path(settings.UPLOAD_DIR) / str(user.client_id) / str(kb.id)
    folder.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}_{filename}"
    stored_path = folder / stored_name
    stored_path.write_bytes(data)

    doc = KnowledgeDocument(
        knowledge_base_id=kb.id,
        name=filename,
        file_type=ext or "txt",
        size_kb=max(1, round(len(data) / 1024)),
        status="processing",
        embedding_status="processing",
        storage_path=str(stored_path),
    )
    db.add(doc)
    await db.flush()

    try:
        text = extract_text(filename, data)
        chunks = chunk_text(text)
        if not chunks:
            raise IngestError("No readable text was found in this document.")
        for index, content in enumerate(chunks):
            db.add(
                KnowledgeChunk(
                    document_id=doc.id,
                    knowledge_base_id=kb.id,
                    chunk_index=index,
                    content=content,
                    tokens=estimate_tokens(content),
                )
            )
        doc.chunks_count = len(chunks)
        doc.tokens = estimate_tokens(text)
        doc.status = "indexed"
        doc.embedding_status = "complete"
    except Exception as exc:  # noqa: BLE001 - surface the failure on the document record
        doc.status = "failed"
        doc.embedding_status = "failed"
        doc.error = str(exc)[:500]

    await db.commit()
    await db.refresh(doc)
    return serialize_document(doc)


@router.post("/{kb_id}/documents/url", response_model=KnowledgeDocumentOut, status_code=status.HTTP_201_CREATED)
async def ingest_url(
    kb_id: str,
    payload: UrlIngest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    kb = await get_kb_for_user(db, user, kb_id)
    try:
        text = await fetch_url_text(payload.url)
    except IngestError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    doc = KnowledgeDocument(
        knowledge_base_id=kb.id,
        name=payload.url.replace("https://", "").replace("http://", "")[:180],
        file_type="url",
        size_kb=0,
        status="processing",
        embedding_status="processing",
    )
    db.add(doc)
    await db.flush()
    try:
        chunks = chunk_text(text)
        if not chunks:
            raise IngestError("No readable text was found on that page.")
        for index, content in enumerate(chunks):
            db.add(
                KnowledgeChunk(
                    document_id=doc.id,
                    knowledge_base_id=kb.id,
                    chunk_index=index,
                    content=content,
                    tokens=estimate_tokens(content),
                )
            )
        doc.chunks_count = len(chunks)
        doc.tokens = estimate_tokens(text)
        doc.status = "indexed"
        doc.embedding_status = "complete"
    except Exception as exc:  # noqa: BLE001
        doc.status = "failed"
        doc.embedding_status = "failed"
        doc.error = str(exc)[:500]

    await db.commit()
    await db.refresh(doc)
    return serialize_document(doc)


@router.delete("/{kb_id}/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(kb_id: str, document_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    kb = await get_kb_for_user(db, user, kb_id)
    try:
        pk = int(document_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Document not found")
    doc = await db.get(KnowledgeDocument, pk)
    if doc is None or doc.knowledge_base_id != kb.id:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.storage_path:
        try:
            Path(doc.storage_path).unlink(missing_ok=True)
        except OSError:
            pass
    await db.delete(doc)
    await db.commit()


@router.post("/{kb_id}/query", response_model=KnowledgeQueryResponse)
async def query_knowledge_base(kb_id: str, payload: KnowledgeQuery, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    kb = await get_kb_for_user(db, user, kb_id)
    results = await retrieve(db, [kb.id], payload.query, payload.top_k)
    return KnowledgeQueryResponse(
        query=payload.query,
        results=[
            KnowledgeQueryResult(chunk_id=str(r["id"]), document_name=str(r.get("documentName", "")), content=str(r["content"]), score=float(r.get("score", 0)))
            for r in results
        ],
    )
