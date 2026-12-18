# Vayu Voice Runtime

Real-time voice runtime for Vayu Voice.ai, built on [Pipecat](https://github.com/pipecat-ai/pipecat) with Sarvam models. It runs your **Vayu agent** – prompt, knowledge base and tools – over a phone call instead of the Sarvam-managed app.

```
Caller ⇄ Twilio Media Streams (WebSocket, 8 kHz μ-law)
              │
              ▼
   Vayu voice runtime (this service)
     ├─ Sarvam Saaras      streaming STT
     ├─ Vayu agent logic   prompt + KB retrieval → Sarvam 105B
     └─ Sarvam Bulbul      streaming TTS
              │ internal API
              ▼
   Vayu FastAPI backend (agents, knowledge, interactions)
```

## Setup

Requires Python 3.11+.

```bash
cd voice-runtime
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r requirements.txt
cp .env.example .env   # fill SARVAM_API_KEY, VAYU_SERVICE_TOKEN, DEFAULT_AGENT_ID
```

The Vayu backend must be running (it serves agent config, retrieval and interaction logging on `/api/internal`, guarded by `VOICE_RUNTIME_TOKEN`).

## Run

```bash
./run.sh          # http://localhost:8765
curl localhost:8765/health
```

## Local call test (no Twilio needed)

`scripts/simulate_twilio.py` speaks to the runtime exactly like Twilio's Media Streams: it sends a `start` event, μ-law audio of your sentence, and saves the agent's reply audio.

```bash
.venv/bin/python scripts/simulate_twilio.py --agent-id 4 --text "मेरी ईएमआई कितनी बाकी है?"
```

The agent's side of the conversation is also persisted in Vayu's `calls` table.

## Connecting Twilio

1. Expose the runtime publicly (e.g. `ngrok http 8765`).
2. On your Twilio number, set the voice webhook to:
   `https://<public-host>/twiml?agent_id=<vayu-agent-id>` (HTTP POST).
3. `/twiml` answers with `<Connect><Stream url="wss://<public-host>/ws">` and passes the agent id as a stream parameter.
4. For outbound calls, create the call with the same `url` parameter and a `To` number.

Set `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` so the runtime can hang up cleanly, and `PUBLIC_BASE_URL` if the wss host differs from the webhook host.

## Notes

- The runtime calls Vayu's internal API with a service token (`X-Vayu-Service-Token`); it never sees user passwords.
- Knowledge retrieval happens per tool call, using the agent's attached knowledge bases in the Vayu backend.
- Twilio sends 8 kHz μ-law audio; the Pipecat Twilio serializer handles the conversion both ways.
