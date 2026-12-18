import httpx
from typing import Any, Dict, List, Optional

from .core.config import settings


class SarvamAPIError(Exception):
    """Raised when a Sarvam endpoint rejects a request."""

    def __init__(self, status_code: int, message: str, payload: Any = None):
        super().__init__(message)
        self.status_code = status_code
        self.message = message
        self.payload = payload


def _error_message(resp: httpx.Response) -> str:
    try:
        data = resp.json()
    except Exception:
        return (resp.text or f"Sarvam API error {resp.status_code}")[:300]
    if isinstance(data, dict):
        err = data.get("error")
        if isinstance(err, dict) and err.get("message"):
            return str(err["message"])
        detail = data.get("detail")
        if isinstance(detail, list):
            parts = []
            for item in detail[:5]:
                if isinstance(item, dict):
                    loc = ".".join(str(x) for x in (item.get("loc") or []) if x != "body")
                    parts.append(f"{loc}: {item.get('msg')}" if loc else str(item.get("msg")))
                else:
                    parts.append(str(item))
            if parts:
                return "Invalid request – " + "; ".join(parts)
        if detail:
            return str(detail)
        if data.get("message"):
            return str(data["message"])
    return str(data)[:300]


def _model_headers() -> Dict[str, str]:
    """Model APIs authenticate with the `api-subscription-key` header."""
    return {"api-subscription-key": settings.model_api_key}


def _voice_headers() -> Dict[str, str]:
    """Voice Agents / Analytics APIs authenticate with `X-API-Key`."""
    return {"X-API-Key": settings.SARVAM_API_KEY}


async def _post_json(url: str, payload: Dict, headers: Dict[str, str], timeout: float = 60) -> Dict:
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(url, json=payload, headers=headers)
    if resp.status_code >= 400:
        try:
            raw = resp.json()
        except Exception:
            raw = resp.text[:1000]
        raise SarvamAPIError(resp.status_code, _error_message(resp), raw)
    return resp.json()


# ── Model APIs ─────────────────────────────────────────────────────────────


async def chat_completion(
    messages: List[Dict[str, Any]],
    model: Optional[str] = None,
    temperature: float = 0.5,
    max_tokens: int = 512,
) -> Dict:
    payload = {
        "model": model or settings.SARVAM_CHAT_MODEL,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    return await _post_json(f"{settings.SARVAM_API_BASE}/v2/chat/completions", payload, _model_headers(), timeout=90)


async def text_to_speech(
    text: str,
    language_code: str = "hi-IN",
    speaker: str = "priya",
    pace: float = 1.0,
    model: Optional[str] = None,
    sample_rate: int = 22050,
) -> Dict:
    payload = {
        "text": text,
        "language_code": language_code,
        "speaker": speaker,
        "pace": max(0.5, min(2.0, pace)),
        "model": model or settings.SARVAM_TTS_MODEL,
        "speech_sample_rate": sample_rate,
        "enable_preprocessing": True,
    }
    return await _post_json(f"{settings.SARVAM_API_BASE}/text-to-speech", payload, _model_headers(), timeout=90)


async def speech_to_text(
    file_bytes: bytes,
    filename: str = "audio.wav",
    content_type: str = "audio/wav",
    language_code: Optional[str] = None,
    mode: str = "transcribe",
    model: Optional[str] = None,
) -> Dict:
    data: Dict[str, str] = {"model": model or settings.SARVAM_STT_MODEL, "mode": mode}
    if language_code and language_code != "unknown":
        data["language_code"] = language_code
    # Sarvam validates the MIME type exactly: "audio/webm;codecs=opus" is rejected,
    # "audio/webm" is accepted. Browsers report the codec parameter, so strip it.
    clean_content_type = (content_type or "application/octet-stream").split(";")[0].strip()
    files = {"file": (filename, file_bytes, clean_content_type)}
    async with httpx.AsyncClient(timeout=90) as client:
        resp = await client.post(
            f"{settings.SARVAM_API_BASE}/speech-to-text", data=data, files=files, headers=_model_headers()
        )
    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _error_message(resp))
    return resp.json()


# ── Voice Agents APIs ─────────────────────────────────────────────────────


async def create_outbound_call(
    to_number: str,
    from_number: str,
    app_id: Optional[str] = None,
    app_version: int = 1,
    connection_id: Optional[str] = None,
    app_overrides: Optional[Dict[str, Any]] = None,
    agent_variables: Optional[Dict[str, Any]] = None,
    webhook_url: Optional[str] = None,
) -> Dict:
    org = settings.SARVAM_ORG_ID
    workspace = settings.SARVAM_WORKSPACE_ID
    url = f"{settings.SARVAM_APPS_BASE}/api/outbounds/v1/orgs/{org}/workspaces/{workspace}/outbounds"

    app_config: Dict[str, Any] = {
        "app_id": app_id or settings.SARVAM_DEFAULT_APP_ID,
        "app_version": app_version,
        "connection_config": {
            "connection_id": connection_id or settings.SARVAM_CONNECTION_ID,
            "agent_phone_number": from_number,
        },
    }
    if app_overrides:
        overrides = {k: v for k, v in app_overrides.items() if v not in (None, "")}
        if overrides:
            app_config["app_overrides"] = overrides
    if agent_variables:
        app_config["agent_variables"] = agent_variables

    payload: Dict[str, Any] = {
        "app_config": app_config,
        "user_config": {"user_phone_number": to_number},
    }
    if webhook_url:
        payload["webhook_config"] = {"url": webhook_url}

    return await _post_json(url, payload, _voice_headers(), timeout=60)


async def get_outbound_status(attempt_id: str) -> Dict:
    org = settings.SARVAM_ORG_ID
    workspace = settings.SARVAM_WORKSPACE_ID
    url = f"{settings.SARVAM_APPS_BASE}/api/outbounds/v1/orgs/{org}/workspaces/{workspace}/outbounds/{attempt_id}"
    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.get(url, headers=_voice_headers())
    if resp.status_code >= 400:
        raise SarvamAPIError(resp.status_code, _error_message(resp))
    return resp.json()
