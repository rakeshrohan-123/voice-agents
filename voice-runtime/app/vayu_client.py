"""Thin client for the Vayu backend internal API."""
from typing import Any

import httpx

from .config import VAYU_API_URL, VAYU_SERVICE_TOKEN


class VayuClient:
    def __init__(self, base_url: str = VAYU_API_URL, token: str = VAYU_SERVICE_TOKEN):
        self._client = httpx.AsyncClient(
            base_url=base_url,
            headers={"X-Vayu-Service-Token": token},
            timeout=20,
        )

    async def aclose(self) -> None:
        await self._client.aclose()

    async def get_agent(self, agent_id: str) -> dict[str, Any]:
        resp = await self._client.get(f"/internal/agents/{agent_id}/runtime")
        resp.raise_for_status()
        return resp.json()

    async def retrieve(self, knowledge_base_ids: list[str], query: str, top_k: int = 5) -> list[dict[str, Any]]:
        if not knowledge_base_ids:
            return []
        resp = await self._client.post(
            "/internal/retrieval",
            json={"knowledgeBaseIds": knowledge_base_ids, "query": query, "topK": top_k},
        )
        resp.raise_for_status()
        return resp.json().get("results", [])

    async def log_interaction(self, payload: dict[str, Any]) -> None:
        resp = await self._client.post("/internal/interactions", json=payload)
        resp.raise_for_status()
