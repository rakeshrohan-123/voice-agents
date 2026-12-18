"""Simulate a Twilio Media Streams call against the local Vayu voice runtime.

Sends μ-law 8 kHz audio of a sentence (synthesized with Sarvam TTS) and saves the
agent's spoken reply. Use it to test the full pipeline without Twilio credentials.

Usage:
    .venv/bin/python scripts/simulate_twilio.py --agent-id 4 --text "मेरी ईएमआई कितनी बाकी है?"
"""
import argparse
import asyncio
import base64
import io
import json
import os
import time
import wave

import audioop
import httpx
import websockets
from dotenv import load_dotenv

load_dotenv()

SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"


async def synthesize(text: str, language: str) -> bytes:
    key = os.getenv("SARVAM_MODEL_API_KEY") or os.getenv("SARVAM_API_KEY", "")
    if not key:
        raise SystemExit("SARVAM_MODEL_API_KEY (or SARVAM_API_KEY) is not set in voice-runtime/.env")
    async with httpx.AsyncClient(timeout=90) as client:
        resp = await client.post(
            SARVAM_TTS_URL,
            headers={"api-subscription-key": key},
            json={
                "text": text,
                "language_code": language,
                "speaker": "priya",
                "model": "bulbul:v3",
                "speech_sample_rate": 8000,
            },
        )
        resp.raise_for_status()
        audios = resp.json().get("audios") or []
    if not audios:
        raise SystemExit("TTS returned no audio")
    return base64.b64decode(audios[0])


def wav_to_ulaw_8k(wav_bytes: bytes) -> bytes:
    with wave.open(io.BytesIO(wav_bytes)) as reader:
        channels = reader.getnchannels()
        sample_rate = reader.getframerate()
        pcm = reader.readframes(reader.getnframes())
    if channels != 1:
        pcm = audioop.tomono(pcm, 2, 0.5, 0.5)
    if sample_rate != 8000:
        pcm, _ = audioop.ratecv(pcm, 2, 1, sample_rate, 8000, None)
    return audioop.lin2ulaw(pcm, 2)


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--agent-id", required=True)
    parser.add_argument("--text", default="मेरी ईएमआई कितनी बाकी है?")
    parser.add_argument("--language", default="hi-IN")
    parser.add_argument("--host", default="localhost:8765")
    parser.add_argument("--seconds", type=float, default=20.0, help="How long to listen for the agent")
    parser.add_argument("--lead-in", type=float, default=4.0, help="Silence before the caller speaks")
    parser.add_argument("--output", default="/tmp/vayu_agent_reply.wav")
    args = parser.parse_args()

    print(f"Synthesizing caller speech: {args.text!r}")
    ulaw = wav_to_ulaw_8k(await synthesize(args.text, args.language))
    print(f"Caller audio: {len(ulaw)} μ-law bytes ({len(ulaw) / 8000:.1f}s)")

    collected = bytearray()
    events: dict[str, int] = {}

    async with websockets.connect(f"ws://{args.host}/ws", max_size=None) as ws:
        await ws.send(json.dumps({"event": "connected", "protocol": "Call", "version": "1.0.0"}))
        await ws.send(
            json.dumps(
                {
                    "event": "start",
                    "start": {
                        "streamSid": "MZsimulator",
                        "callSid": f"CAsim{int(time.time())}",
                        "from": "+919999999999",
                        "to": "+918064264461",
                        "customParameters": {"agent_id": args.agent_id},
                    },
                }
            )
        )

        async def send_audio() -> None:
            """Stream like Twilio: continuous 20 ms frames, speech preceded by a pause."""
            frames = [ulaw[i : i + 160] for i in range(0, len(ulaw), 160)]
            silence = b"\xff" * 160  # μ-law silence
            lead_in_frames = int(args.lead_in / 0.02)
            total_frames = int(args.seconds / 0.02)
            for index in range(total_frames):
                offset = index - lead_in_frames
                payload = frames[offset] if 0 <= offset < len(frames) else silence
                await ws.send(
                    json.dumps({"event": "media", "media": {"payload": base64.b64encode(payload).decode()}})
                )
                await asyncio.sleep(0.02)

        async def collect() -> None:
            deadline = time.time() + args.seconds
            while time.time() < deadline:
                remaining = max(0.1, deadline - time.time())
                try:
                    raw = await asyncio.wait_for(ws.recv(), timeout=remaining)
                except asyncio.TimeoutError:
                    break
                message = json.loads(raw)
                event = message.get("event", "unknown")
                events[event] = events.get(event, 0) + 1
                if event == "media" and message.get("media", {}).get("payload"):
                    collected.extend(base64.b64decode(message["media"]["payload"]))

        await asyncio.gather(send_audio(), collect())
        await ws.send(json.dumps({"event": "stop"}))

    pcm = audioop.ulaw2lin(bytes(collected), 2)
    with wave.open(args.output, "wb") as writer:
        writer.setnchannels(1)
        writer.setsampwidth(2)
        writer.setframerate(8000)
        writer.writeframes(pcm)

    print(f"Agent audio received: {len(collected)} μ-law bytes -> {args.output}")
    print(f"Stream events: {events}")


if __name__ == "__main__":
    asyncio.run(main())
