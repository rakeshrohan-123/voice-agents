import base64
import hashlib
import hmac
import time

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse

from ..core.config import settings
from ..models.user import User
from .deps import get_current_user

router = APIRouter()

RECORDING_TTL_SECONDS = 3600


def make_recording_token(interaction_id: str, ttl: int = RECORDING_TTL_SECONDS) -> str:
    expires = int(time.time()) + ttl
    payload = f"{interaction_id}:{expires}"
    signature = hmac.new(settings.SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return base64.urlsafe_b64encode(f"{payload}:{signature}".encode()).decode()


def verify_recording_token(token: str) -> str:
    try:
        raw = base64.urlsafe_b64decode(token.encode()).decode()
        interaction_id, expires, signature = raw.rsplit(":", 2)
    except Exception:  # noqa: BLE001
        raise HTTPException(status_code=403, detail="Invalid recording token")
    if int(expires) < time.time():
        raise HTTPException(status_code=403, detail="Recording link expired")
    expected = hmac.new(settings.SECRET_KEY.encode(), f"{interaction_id}:{expires}".encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature, expected):
        raise HTTPException(status_code=403, detail="Invalid recording token")
    return interaction_id


def _base_url() -> str:
    return (
        f"{settings.SARVAM_APPS_BASE}/api/analytics/v1/{settings.SARVAM_ORG_ID}"
        f"/{settings.SARVAM_WORKSPACE_ID}/{settings.SARVAM_DEFAULT_APP_ID}"
    )


def _headers() -> dict:
    return {"X-API-Key": settings.SARVAM_API_KEY}


@router.get("/call-logs")
async def get_call_logs(
    hours: int = Query(default=24, ge=1, le=720),
    limit: int = Query(default=50, ge=1, le=200),
    include_transcript: bool = Query(default=True),
    _: User = Depends(get_current_user),
):
    from datetime import datetime, timedelta, timezone

    ist = timezone(timedelta(hours=5, minutes=30))
    now = datetime.now(ist)
    start = now - timedelta(hours=hours)
    params = {
        "start_datetime": start.strftime("%Y-%m-%dT%H:%M:%S+05:30"),
        "end_datetime": now.strftime("%Y-%m-%dT%H:%M:%S+05:30"),
        "limit": limit,
        "include_transcript": str(include_transcript).lower(),
        "sort_by": "start_datetime",
        "sort_order": "desc",
    }
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.get(f"{_base_url()}/interactions", headers=_headers(), params=params)
        if resp.status_code == 200:
            return resp.json()
        raise HTTPException(status_code=resp.status_code, detail={"error": "Sarvam analytics error", "response": resp.text[:400]})
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Analytics fetch error: {exc}")


@router.get("/call-attempts")
async def get_call_attempts(
    hours: int = Query(default=24, ge=1, le=720),
    limit: int = Query(default=20, ge=1, le=100),
    _: User = Depends(get_current_user),
):
    """Attempts are recorded before post-call processing finishes, so they surface new calls sooner."""
    from datetime import datetime, timedelta, timezone

    ist = timezone(timedelta(hours=5, minutes=30))
    now = datetime.now(ist)
    start = now - timedelta(hours=hours)
    params = {
        "start_datetime": start.strftime("%Y-%m-%dT%H:%M:%S+05:30"),
        "end_datetime": now.strftime("%Y-%m-%dT%H:%M:%S+05:30"),
        "limit": limit,
    }
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.get(f"{_base_url()}/attempts", headers=_headers(), params=params)
        if resp.status_code == 200:
            return resp.json()
        raise HTTPException(status_code=resp.status_code, detail={"error": "Sarvam attempts error", "response": resp.text[:400]})
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Attempts fetch error: {exc}")


@router.get("/call-logs/{interaction_id:path}/transcript")
async def get_call_transcript(interaction_id: str, _: User = Depends(get_current_user)):
    encoded = interaction_id.replace("/", "%2F")
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.get(f"{_base_url()}/transcripts/{encoded}", headers=_headers())
        if resp.status_code == 200:
            return resp.json()
        raise HTTPException(status_code=resp.status_code, detail=resp.text[:400])
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/call-logs/{interaction_id:path}/recording")
async def get_call_recording_info(interaction_id: str, _: User = Depends(get_current_user)):
    token = make_recording_token(interaction_id)
    return {
        "interaction_id": interaction_id,
        "proxy_stream_url": f"/api/analytics/call-logs/{interaction_id}/stream-recording?token={token}",
        "expires_in": RECORDING_TTL_SECONDS,
    }


@router.api_route("/call-logs/{interaction_id:path}/stream-recording", methods=["GET", "HEAD"])
async def stream_call_recording(interaction_id: str, request: Request, token: str = Query(default="")):
    if not token:
        raise HTTPException(status_code=401, detail="A recording token is required")
    token_id = verify_recording_token(token)
    if token_id != interaction_id:
        raise HTTPException(status_code=403, detail="Recording token does not match this call")

    encoded = interaction_id.replace("/", "%2F")
    url = f"{_base_url()}/recordings/{encoded}"
    headers = _headers()
    range_header = request.headers.get("range")
    if range_header:
        headers["Range"] = range_header

    client = httpx.AsyncClient(timeout=60)
    try:
        upstream_req = client.build_request("GET", url, headers=headers)
        upstream = await client.send(upstream_req, stream=True)
        if upstream.status_code not in (200, 206):
            detail = (await upstream.aread())[:300]
            await upstream.aclose()
            await client.aclose()
            raise HTTPException(status_code=upstream.status_code, detail=detail.decode("utf-8", "replace"))

        passthrough: dict[str, str] = {"Accept-Ranges": upstream.headers.get("accept-ranges", "bytes")}
        for header in ("content-range", "content-length"):
            if upstream.headers.get(header):
                passthrough[header] = upstream.headers[header]

        if request.method == "HEAD":
            await upstream.aclose()
            await client.aclose()
            return StreamingResponse(iter(()), status_code=upstream.status_code, headers=passthrough, media_type="audio/wav")

        async def audio_stream():
            try:
                async for chunk in upstream.aiter_bytes():
                    yield chunk
            finally:
                await upstream.aclose()
                await client.aclose()

        return StreamingResponse(
            audio_stream(),
            status_code=upstream.status_code,
            media_type=upstream.headers.get("content-type", "audio/wav"),
            headers=passthrough,
        )
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        await client.aclose()
        raise HTTPException(status_code=502, detail=f"Failed to stream recording: {exc}")
