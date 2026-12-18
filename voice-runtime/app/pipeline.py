"""Pipecat pipeline that runs a Vayu agent over a Twilio Media Stream."""
import time
from typing import Any

from loguru import logger
from pipecat.adapters.llm.schemas.function_schema import FunctionSchema
from pipecat.frames.frames import TTSSpeakFrame
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.worker import PipelineParams, PipelineWorker
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import LLMContextAggregatorPair
from pipecat.serializers.twilio import TwilioFrameSerializer
from pipecat.services.llm_service import FunctionCallParams
from pipecat.services.sarvam.llm import SarvamLLMService
from pipecat.services.sarvam.stt import SarvamRealtimeSTTService
from pipecat.services.sarvam.tts import SarvamTTSService
from pipecat.transports.websocket.fastapi import FastAPIWebsocketParams, FastAPIWebsocketTransport
from pipecat.workers.runner import WorkerRunner

from .config import SARVAM_MODEL_API_KEY, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN
from .vayu_client import VayuClient


def build_system_prompt(agent: dict[str, Any]) -> str:
    parts: list[str] = []
    prompt = (agent.get("systemPrompt") or "").strip()
    parts.append(prompt or "You are a helpful, concise voice assistant for an enterprise customer.")
    if agent.get("personality"):
        parts.append(f"Personality: {agent['personality']}")
    if agent.get("endCallRules"):
        parts.append(f"End-of-call rules: {agent['endCallRules']}")
    if agent.get("fallbackMessage"):
        parts.append(f'If you cannot understand the caller, say: "{agent["fallbackMessage"]}"')
    parts.append(
        "You are speaking on a live phone call. Keep replies short (one to three sentences), "
        "avoid markdown, lists and emoji, and confirm details before acting."
    )
    if agent.get("knowledgeBaseIds"):
        parts.append(
            'When you need company facts, call the "search_knowledge" tool with a short standalone query. '
            "Never invent policy details that are not in the retrieved documents."
        )
    return "\n\n".join(parts)


def extract_turns(messages: list[Any] | None) -> list[dict[str, str]]:
    turns: list[dict[str, str]] = []
    for message in messages or []:
        if not isinstance(message, dict):
            continue
        role = message.get("role")
        if role not in ("user", "assistant"):
            continue
        content = message.get("content")
        if isinstance(content, str):
            text = content
        elif isinstance(content, list):
            text = " ".join(str(p.get("text", "")) for p in content if isinstance(p, dict))
        else:
            text = str(content or "")
        if text.strip():
            turns.append({"role": role, "text": text.strip()})
    return turns


async def run_twilio_call(
    websocket,
    *,
    stream_sid: str,
    call_sid: str,
    agent_id: str,
    vayu: VayuClient,
    from_number: str = "",
    to_number: str = "",
) -> None:
    agent = await vayu.get_agent(agent_id)

    language = agent.get("language") or "hi-IN"
    voice = agent.get("voice") or "priya"
    tts_model = agent.get("ttsModel") or "bulbul:v3"
    llm_model = agent.get("llmModel") or "sarvam-105b-conversations"
    kb_ids: list[str] = agent.get("knowledgeBaseIds") or []

    serializer = TwilioFrameSerializer(
        stream_sid=stream_sid,
        call_sid=call_sid,
        account_sid=TWILIO_ACCOUNT_SID or None,
        auth_token=TWILIO_AUTH_TOKEN or None,
        params=TwilioFrameSerializer.InputParams(auto_hang_up=False),
    )
    transport = FastAPIWebsocketTransport(
        websocket=websocket,
        params=FastAPIWebsocketParams(
            audio_in_enabled=True,
            audio_out_enabled=True,
            add_wav_header=False,
            serializer=serializer,
        ),
    )

    stt = SarvamRealtimeSTTService(
        api_key=SARVAM_MODEL_API_KEY,
        sample_rate=8000,
        settings=SarvamRealtimeSTTService.Settings(
            model="saaras:v4",
            language=language,
            mode="transcribe",
            stream_type="fast",
        ),
    )
    tts = SarvamTTSService(
        api_key=SARVAM_MODEL_API_KEY,
        settings=SarvamTTSService.Settings(
            model=tts_model,
            voice=voice,
            language=language,
            pace=float(agent.get("speed") or 1.0),
        ),
        sample_rate=8000,
    )
    llm = SarvamLLMService(
        api_key=SARVAM_MODEL_API_KEY,
        settings=SarvamLLMService.Settings(
            model=llm_model,
            system_instruction=build_system_prompt(agent),
            temperature=float(agent.get("temperature") or 0.4),
        ),
    )

    tools: list[FunctionSchema] = []
    if kb_ids:

        async def search_knowledge(params: FunctionCallParams) -> None:
            query = str((params.arguments or {}).get("query", "")).strip()
            if not query:
                await params.result_callback("No query was provided.")
                return
            try:
                results = await vayu.retrieve(kb_ids, query, top_k=5)
            except Exception as exc:  # noqa: BLE001
                logger.warning("Knowledge retrieval failed: {}", exc)
                await params.result_callback("The knowledge base is temporarily unavailable.")
                return
            if not results:
                await params.result_callback("No matching documents were found.")
                return
            text = "\n\n".join(
                f"[{r.get('documentName') or 'document'}] {r.get('content') or ''}" for r in results
            )
            await params.result_callback(text[:6000])

        tools.append(
            FunctionSchema(
                name="search_knowledge",
                description=(
                    "Search the company knowledge base for policies, product details, pricing or FAQs. "
                    "Use a short, standalone query."
                ),
                properties={"query": {"type": "string", "description": "Search query for the knowledge base"}},
                required=["query"],
            )
        )
        llm.register_function("search_knowledge", search_knowledge)

    context = LLMContext(tools=tools)
    aggregator = LLMContextAggregatorPair(context)

    pipeline = Pipeline(
        [
            transport.input(),
            stt,
            aggregator.user(),
            llm,
            tts,
            transport.output(),
            aggregator.assistant(),
        ]
    )

    worker = PipelineWorker(
        pipeline,
        params=PipelineParams(audio_in_sample_rate=8000, audio_out_sample_rate=8000),
    )
    runner = WorkerRunner(handle_sigint=False)
    await runner.add_workers(worker)

    started_at = time.time()
    greeting = (agent.get("welcomeMessage") or "Hello, how can I help you?").strip()

    @transport.event_handler("on_client_connected")
    async def on_client_connected(transport, client):  # noqa: ARG001
        logger.info("Caller connected – speaking greeting")
        await worker.queue_frames([TTSSpeakFrame(greeting)])

    @transport.event_handler("on_client_disconnected")
    async def on_client_disconnected(transport, client):  # noqa: ARG001
        logger.info("Caller disconnected")
        await runner.cancel()

    logger.info(
        "Starting Vayu call agent={} sid={} language={} voice={} kb={}",
        agent_id,
        call_sid,
        language,
        voice,
        len(kb_ids),
    )

    try:
        await runner.run()
    finally:
        transcript = extract_turns(context.get_messages())
        try:
            await vayu.log_interaction(
                {
                    "agentId": agent_id,
                    "callSid": call_sid,
                    "direction": "inbound",
                    "fromNumber": from_number,
                    "toNumber": to_number,
                    "durationSeconds": int(time.time() - started_at),
                    "status": "completed",
                    "transcript": transcript,
                    "provider": "vayu-runtime",
                }
            )
            logger.info("Interaction persisted ({} turns)", len(transcript))
        except Exception as exc:  # noqa: BLE001
            logger.warning("Could not persist interaction: {}", exc)
