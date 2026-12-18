"""FastAPI server exposing the Twilio Media Streams WebSocket for the Vayu runtime."""
import json
import time

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import PlainTextResponse, Response
from loguru import logger

from .config import DEFAULT_AGENT_ID, PUBLIC_BASE_URL
from .pipeline import run_twilio_call
from .vayu_client import VayuClient

app = FastAPI(title="Vayu Voice Runtime", version="0.1.0")


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "service": "vayu-voice-runtime"}


def _wss_base(request: Request) -> str:
    if PUBLIC_BASE_URL:
        base = PUBLIC_BASE_URL
        if base.startswith("https://"):
            base = "wss://" + base[len("https://") :]
        elif base.startswith("http://"):
            base = "ws://" + base[len("http://") :]
        return base.rstrip("/")
    host = request.headers.get("host") or "localhost:8765"
    return f"wss://{host}"


@app.api_route("/twiml", methods=["GET", "POST"])
async def twiml(request: Request):
    """Twilio webhook: returns TwiML that streams the call audio to this service."""
    agent_id = request.query_params.get("agent_id") or DEFAULT_AGENT_ID
    if not agent_id:
        return PlainTextResponse("No agent_id configured for this call.", status_code=400)
    stream_url = f"{_wss_base(request)}/ws"
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        "<Response><Connect>"
        f'<Stream url="{stream_url}">'
        f'<Parameter name="agent_id" value="{agent_id}" />'
        "</Stream>"
        "</Connect></Response>"
    )
    return Response(content=xml, media_type="application/xml")


@app.websocket("/ws")
async def media_stream(websocket: WebSocket) -> None:
    await websocket.accept()

    start: dict = {}
    try:
        while not start:
            message = await websocket.receive_json()
            if message.get("event") == "start":
                start = message.get("start") or {}
    except (WebSocketDisconnect, json.JSONDecodeError, RuntimeError):
        return

    stream_sid = start.get("streamSid") or ""
    call_sid = start.get("callSid") or f"call_{int(time.time())}"
    custom = start.get("customParameters") or {}
    agent_id = custom.get("agent_id") or DEFAULT_AGENT_ID

    if not agent_id:
        logger.error("No agent_id in the media stream and DEFAULT_AGENT_ID is not set")
        await websocket.close(code=1008)
        return

    logger.info("Twilio stream started sid={} call={} agent={}", stream_sid, call_sid, agent_id)
    vayu = VayuClient()
    try:
        await run_twilio_call(
            websocket,
            stream_sid=stream_sid,
            call_sid=call_sid,
            agent_id=agent_id,
            vayu=vayu,
            from_number=start.get("from") or "",
            to_number=start.get("to") or "",
        )
    except Exception as exc:  # noqa: BLE001
        logger.exception("Call pipeline failed: {}", exc)
    finally:
        await vayu.aclose()
        try:
            await websocket.close()
        except Exception:  # noqa: BLE001
            pass
