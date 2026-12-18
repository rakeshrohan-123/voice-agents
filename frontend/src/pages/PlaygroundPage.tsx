import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Clock3,
  Languages,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import api from '../services/api';
import { useAgents } from '../context/AgentsContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Select } from '../components/ui/Form';
import { EmptyState } from '../components/ui/EmptyState';
import { languageName } from '../lib/constants';
import { apiErrorMessage, cn, formatTime } from '../lib/utils';

interface ChatMessage {
  id: string;
  sender: 'agent' | 'user' | 'system';
  text: string;
  at: string;
  audioBase64?: string | null;
  latencyMs?: number;
  sources?: string[];
}

interface ErrorEntry {
  id: string;
  at: string;
  message: string;
}

const MAX_RECORDING_SECONDS = 30;

export const PlaygroundPage: React.FC = () => {
  const { agents, loading: agentsLoading } = useAgents();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('agent') || agents[0]?.id || '';
  const [agentId, setAgentId] = useState(initialId);

  const agent = useMemo(() => agents.find((a) => a.id === agentId) ?? agents[0], [agents, agentId]);

  const [active, setActive] = useState(false);
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [handsFree, setHandsFree] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [latency, setLatency] = useState<{ stt?: number; reply?: number; tts?: number }>({});
  const [errors, setErrors] = useState<ErrorEntry[]>([]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const vadRef = useRef<{ ctx: AudioContext; raf: number } | null>(null);
  const handsFreeRef = useRef(true);
  const activeRef = useRef(false);
  const turnBusyRef = useRef(false);
  const discardRef = useRef(false);
  const nextTurnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    handsFreeRef.current = handsFree;
  }, [handsFree]);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const logError = (message: string) =>
    setErrors((prev) => [{ id: Math.random().toString(36).slice(2), at: new Date().toISOString(), message }, ...prev].slice(0, 20));

  const pushMessage = (msg: Omit<ChatMessage, 'id' | 'at'>) =>
    setMessages((prev) => [...prev, { ...msg, id: Math.random().toString(36).slice(2), at: new Date().toISOString() }]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  useEffect(() => {
    if (agent && searchParams.get('agent') !== agent.id) {
      setSearchParams({ agent: agent.id }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent?.id]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      if (vadRef.current) {
        cancelAnimationFrame(vadRef.current.raf);
        void vadRef.current.ctx.close();
        vadRef.current = null;
      }
      if (nextTurnTimer.current) clearTimeout(nextTurnTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!listening) return;
    const timer = setInterval(() => {
      // Display only – the VAD loop enforces the actual 30s cap.
      setRecordSeconds((s) => Math.min(MAX_RECORDING_SECONDS, s + 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [listening]);

  const speakFallback = (text: string, onDone?: () => void) => {
    if (!window.speechSynthesis) {
      onDone?.();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = agent?.language ?? 'hi-IN';
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => {
      setSpeaking(false);
      onDone?.();
    };
    utterance.onerror = () => {
      setSpeaking(false);
      onDone?.();
    };
    window.speechSynthesis.speak(utterance);
  };

  const playAudio = (base64: string | null | undefined, fallbackText: string, onDone?: () => void) => {
    audioRef.current?.pause();
    if (base64) {
      const audio = new Audio(`data:audio/wav;base64,${base64}`);
      audioRef.current = audio;
      audio.onplay = () => setSpeaking(true);
      audio.onended = () => {
        setSpeaking(false);
        onDone?.();
      };
      audio.onerror = () => speakFallback(fallbackText, onDone);
      audio.play().catch(() => speakFallback(fallbackText, onDone));
    } else {
      speakFallback(fallbackText, onDone);
    }
  };

  const startSession = async () => {
    if (!agent) return;
    setActive(true);
    setMessages([]);
    setErrors([]);
    setLatency({});
    const greeting = agent.instructions.welcomeMessage || 'Hello, how can I help you today?';
    pushMessage({ sender: 'agent', text: greeting });

    const started = performance.now();
    try {
      const resp = await api.post('/voice/tts', {
        text: greeting,
        language_code: agent.language,
        speaker: agent.model.voice,
        pace: agent.model.speed,
      });
      const ms = Math.round(performance.now() - started);
      setLatency((l) => ({ ...l, tts: ms }));
      const audio = resp.data?.audio_base64 ?? null;
      setMessages((prev) => prev.map((m, i) => (i === prev.length - 1 ? { ...m, audioBase64: audio, latencyMs: ms } : m)));
      playAudio(audio, greeting, scheduleNextTurn);
      if (!audio) logError(`TTS unavailable: ${resp.data?.detail || resp.data?.status || 'no audio returned'}`);
    } catch (err) {
      logError(`Greeting TTS failed: ${apiErrorMessage(err, 'request failed')}`);
      speakFallback(greeting, scheduleNextTurn);
    }
  };

  const endSession = () => {
    setActive(false);
    activeRef.current = false;
    setListening(false);
    setSpeaking(false);
    audioRef.current?.pause();
    audioRef.current = null;
    window.speechSynthesis?.cancel();
    if (nextTurnTimer.current) clearTimeout(nextTurnTimer.current);
    if (vadRef.current) {
      cancelAnimationFrame(vadRef.current.raf);
      void vadRef.current.ctx.close();
      vadRef.current = null;
    }
    if (recorderRef.current?.state === 'recording') {
      discardRef.current = true;
      recorderRef.current.stop();
    }
    turnBusyRef.current = false;
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || !active || !agent || sending) return;
    const history = messages
      .filter((m) => m.sender !== 'system')
      .map((m) => ({ role: m.sender === 'agent' ? 'assistant' : 'user', content: m.text }));

    pushMessage({ sender: 'user', text: text.trim() });
    setInput('');
    setSending(true);
    const started = performance.now();
    try {
      const resp = await api.post('/voice/chat', {
        agent_id: agent.id,
        message: text.trim(),
        language: agent.language,
        history,
        with_audio: true,
      });
      const wallMs = Math.round(performance.now() - started);
      const ms = resp.data?.latency_ms ?? wallMs;
      setLatency((l) => ({ ...l, reply: ms }));
      const reply = resp.data?.reply || '…';
      pushMessage({ sender: 'agent', text: reply, audioBase64: resp.data?.audio_base64 ?? null, latencyMs: ms, sources: resp.data?.sources ?? [] });
      playAudio(resp.data?.audio_base64, reply, scheduleNextTurn);
      if (resp.data?.tts_status?.startsWith('error')) logError(`TTS: ${resp.data.tts_status}`);
    } catch (err) {
      logError(`Chat failed: ${apiErrorMessage(err, 'request failed')}`);
      pushMessage({ sender: 'system', text: 'The agent could not respond. Check the error log and your backend connection.' });
    } finally {
      setSending(false);
    }
  };

  const stopVad = () => {
    if (!vadRef.current) return;
    cancelAnimationFrame(vadRef.current.raf);
    void vadRef.current.ctx.close();
    vadRef.current = null;
  };

  /** Stops the turn after ~1.2s of silence once the caller has spoken. */
  const startVad = (stream: MediaStream, recorder: MediaRecorder) => {
    stopVad();
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let spoke = false;
    let silenceSince = 0;
    const startedAt = performance.now();

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const now = performance.now();

      if (rms > 0.035) {
        spoke = true;
        silenceSince = 0;
      } else if (spoke) {
        if (!silenceSince) silenceSince = now;
        else if (now - silenceSince > 1200) {
          if (recorder.state === 'recording') recorder.stop();
          return;
        }
      }

      if (now - startedAt > MAX_RECORDING_SECONDS * 1000) {
        if (!spoke) discardRef.current = true;
        if (recorder.state === 'recording') recorder.stop();
        return;
      }

      if (vadRef.current) vadRef.current.raf = requestAnimationFrame(tick);
    };

    vadRef.current = { ctx, raf: requestAnimationFrame(tick) };
  };

  const scheduleNextTurn = () => {
    if (!handsFreeRef.current || !activeRef.current) return;
    if (nextTurnTimer.current) clearTimeout(nextTurnTimer.current);
    nextTurnTimer.current = setTimeout(() => {
      if (handsFreeRef.current && activeRef.current && !turnBusyRef.current) void startListening();
    }, 450);
  };

  const startListening = async () => {
    if (turnBusyRef.current || transcribing || speaking) return;
    setMicError(null);
    if (!window.isSecureContext) {
      setMicError('Microphone access needs HTTPS or localhost.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('This browser does not support microphone recording. Try Chrome, Edge or Safari.');
      return;
    }
    turnBusyRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        turnBusyRef.current = false;
        setListening(false);
        stopVad();
        stream.getTracks().forEach((t) => t.stop());
        if (discardRef.current) {
          discardRef.current = false;
          return;
        }
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        void transcribe(blob);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecordSeconds(0);
      setListening(true);
      startVad(stream, recorder);
    } catch (err) {
      turnBusyRef.current = false;
      const name = (err as DOMException).name;
      const message =
        name === 'NotAllowedError' || name === 'SecurityError'
          ? 'Microphone permission denied. Allow it in your browser site settings and retry.'
          : name === 'NotFoundError'
            ? 'No microphone was found on this device.'
            : `Microphone unavailable: ${(err as Error).message}`;
      setMicError(message);
      logError(message);
    }
  };

  const stopListening = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    setListening(false);
  };

  const transcribe = async (blob: Blob) => {
    if (!agent) return;
    setTranscribing(true);
    setMicError(null);
    const started = performance.now();
    try {
      const ext = blob.type.includes('webm') ? 'webm' : blob.type.includes('mp4') ? 'mp4' : blob.type.includes('ogg') ? 'ogg' : 'wav';
      const normalizedType = blob.type.split(';')[0].trim() || 'audio/webm';
      const upload = new File([blob], `speech.${ext}`, { type: normalizedType });
      const form = new FormData();
      form.append('file', upload);
      form.append('language_code', agent.language);
      form.append('mode', 'transcribe');
      const resp = await api.post('/voice/stt', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      const ms = Math.round(performance.now() - started);
      setLatency((l) => ({ ...l, stt: ms }));
      const transcript = String(resp.data?.transcript ?? '').trim();
      if (!transcript) {
        setMicError('Speech recognition returned an empty transcript. Try speaking a little longer.');
        logError('Speech recognition returned an empty transcript.');
        return;
      }
      if (handsFreeRef.current && activeRef.current) {
        await sendMessage(transcript);
      } else {
        setInput(transcript);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    } catch (err) {
      const message = `Speech recognition failed: ${apiErrorMessage(err, 'request failed')}`;
      setMicError(message);
      logError(message);
    } finally {
      setTranscribing(false);
    }
  };

  if (agentsLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
      </div>
    );
  }

  if (!agent) {
    return (
      <EmptyState
        icon={<Bot className="h-5 w-5" />}
        title="No agents available"
        description="Create an agent first, then return to the playground to test it."
        action={<Link to="/agents/new"><Button>Create agent</Button></Link>}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agent playground"
        description="Test the agent over text or voice before it handles a real call. Replies use the live Sarvam pipeline."
        actions={
          <>
            <Select value={agent.id} onChange={(e) => setAgentId(e.target.value)} disabled={active} className="h-9 w-full min-w-[200px] text-xs sm:w-64" aria-label="Select agent">
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
            {active ? (
              <Button variant="danger" leftIcon={<PhoneOff className="h-4 w-4" />} onClick={endSession}>End session</Button>
            ) : (
              <Button leftIcon={<PhoneCall className="h-4 w-4" />} onClick={() => void startSession()}>Start session</Button>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left rail */}
        <div className="space-y-4 lg:col-span-4 xl:col-span-3">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Agent configuration</CardTitle>
                <CardDescription>Used for this session</CardDescription>
              </div>
              <Link to={`/agents/${agent.id}/edit`} className="text-ink-400 hover:text-ink-700" title="Edit agent">
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3 text-[12px]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-canvas text-ink-500"><Bot className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink-900">{agent.name}</p>
                  <p className="text-[10.5px] text-muted">{languageName(agent.language)}</p>
                </div>
              </div>
              {[
                ['LLM', agent.model.llm],
                ['STT', agent.model.stt],
                ['TTS', `${agent.model.tts} · ${agent.model.voice}`],
                ['Knowledge', `${agent.knowledgeBaseIds.length} attached`],
                ['Speed', `${agent.model.speed.toFixed(2)}×`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 border-t border-line pt-2 text-[11px] first:border-0 first:pt-0">
                  <span className="text-muted">{k}</span>
                  <span className="truncate font-medium text-ink-700">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Turn latency</CardTitle>
              <Badge variant="neutral">Measured</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'STT (Sarvam)', value: latency.stt, icon: <Mic className="h-3.5 w-3.5" /> },
                { label: 'LLM + TTS reply', value: latency.reply, icon: <Zap className="h-3.5 w-3.5" /> },
                { label: 'TTS (greeting)', value: latency.tts, icon: <Volume2 className="h-3.5 w-3.5" /> },
              ].map((m) => (
                <div key={m.label} className="flex items-center justify-between rounded-md border border-line bg-canvas/50 px-2.5 py-1.5 text-[11px]">
                  <span className="flex items-center gap-1.5 text-ink-600"><span className="text-ink-400">{m.icon}</span>{m.label}</span>
                  <span className={cn('num font-mono font-medium', m.value ? 'text-ink-900' : 'text-ink-300')}>{m.value ? `${m.value} ms` : '—'}</span>
                </div>
              ))}
              <p className="pt-1 text-[10px] leading-relaxed text-ink-400">
                Voice input is recorded in the browser and transcribed by Sarvam Saaras; replies are generated and spoken by the platform backend.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Error log</CardTitle>
              {errors.length > 0 && <button onClick={() => setErrors([])} className="text-[11px] text-ink-400 hover:text-ink-700">Clear</button>}
            </CardHeader>
            <CardContent>
              {errors.length === 0 ? (
                <p className="py-2 text-center text-[11px] text-ink-400">No errors in this session.</p>
              ) : (
                <ul className="max-h-48 space-y-2 overflow-y-auto">
                  {errors.map((e) => (
                    <li key={e.id} className="rounded-md border border-red-100 bg-red-50/60 px-2.5 py-1.5 text-[10.5px] leading-snug text-red-700">
                      <span className="num mr-1.5 font-mono text-red-400">{formatTime(e.at)}</span>
                      {e.message}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Conversation */}
        <Card className="flex min-h-[560px] flex-col lg:col-span-8 xl:col-span-9">
          <CardHeader className="items-center">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                {active && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
                <span className={cn('relative inline-flex h-2 w-2 rounded-full', active ? 'bg-emerald-500' : 'bg-ink-300')} />
              </span>
              <div>
                <CardTitle>{active ? 'Session in progress' : 'Session idle'}</CardTitle>
                <CardDescription>
                  {active
                    ? speaking
                      ? 'Agent is speaking…'
                      : listening
                        ? `Recording… ${recordSeconds}s / ${MAX_RECORDING_SECONDS}s`
                        : transcribing
                          ? 'Transcribing your speech…'
                          : 'Waiting for your message'
                    : 'Start a session to talk to the agent.'}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="hidden sm:inline-flex"><Languages className="mr-1 h-3 w-3" /> {languageName(agent.language)}</Badge>
              {messages.length > 0 && (
                <Button variant="ghost" size="sm" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => setMessages([])}>Reset</Button>
              )}
            </div>
          </CardHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {messages.length === 0 ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-ink-400"><Sparkles className="h-4 w-4" /></span>
                <p className="mt-3 text-[13px] font-medium text-ink-700">Nothing to show yet</p>
                <p className="mt-1 max-w-xs text-[11.5px] leading-relaxed text-muted">
                  Press <strong>Start session</strong> to hear the agent's greeting, then reply by text or microphone.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={cn('flex gap-2.5', m.sender === 'user' ? 'justify-end' : 'justify-start')}>
                  {m.sender !== 'user' && (
                    <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold', m.sender === 'agent' ? 'bg-brand-50 text-brand-700' : 'bg-red-50 text-red-600')}>
                      {m.sender === 'agent' ? 'AI' : <AlertTriangle className="h-3.5 w-3.5" />}
                    </span>
                  )}
                  <div className={cn('max-w-[85%] sm:max-w-[75%]', m.sender === 'user' && 'text-right')}>
                    <div className={cn('inline-block rounded-lg border px-3.5 py-2.5 text-left text-[12.5px] leading-relaxed', m.sender === 'user' ? 'rounded-tr-sm border-brand-600 bg-brand-600 text-white' : m.sender === 'agent' ? 'rounded-tl-sm border-line bg-white text-ink-800' : 'rounded-tl-sm border-red-100 bg-red-50 text-red-700')}>
                      {m.text}
                      {m.sender === 'agent' && m.audioBase64 && (
                        <button onClick={() => playAudio(m.audioBase64, m.text)} className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-brand-600 hover:text-brand-700">
                          <Volume2 className="h-3 w-3" /> Replay audio
                        </button>
                      )}
                      {m.sources && m.sources.length > 0 && (
                        <p className="mt-1.5 border-t border-line pt-1 text-[9.5px] text-ink-400">
                          Grounded in: {m.sources.join(', ')}
                        </p>
                      )}
                    </div>
                    <div className={cn('mt-1 flex items-center gap-2 text-[9.5px] text-ink-400', m.sender === 'user' ? 'justify-end' : 'justify-start')}>
                      <span>{formatTime(m.at)}</span>
                      {m.latencyMs && <span className="num inline-flex items-center gap-0.5 font-mono"><Clock3 className="h-2.5 w-2.5" /> {m.latencyMs} ms</span>}
                    </div>
                  </div>
                </div>
              ))
            )}
            {transcribing && (
              <div className="flex justify-end">
                <p className="flex items-center gap-1.5 rounded-lg border border-dashed border-brand-200 bg-brand-50/50 px-3 py-2 text-[11.5px] italic text-brand-700">
                  <Loader2 className="h-3 w-3 animate-spin" /> Transcribing…
                </p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-line p-3 sm:p-4">
            <form onSubmit={(e) => { e.preventDefault(); void sendMessage(input); }} className="flex items-center gap-2">
              <button
                type="button"
                onClick={listening ? stopListening : () => void startListening()}
                disabled={transcribing}
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors disabled:opacity-40',
                  listening
                    ? 'animate-pulse-soft border-red-200 bg-red-50 text-red-600'
                    : 'border-line bg-white text-ink-500 hover:bg-ink-50',
                )}
                title={listening ? 'Stop recording' : 'Speak your reply'}
                aria-label={listening ? 'Stop recording' : 'Speak your reply'}
              >
                {transcribing ? <Loader2 className="h-4 w-4 animate-spin" /> : listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={!active}
                placeholder={active ? 'Type a reply, or use the microphone…' : 'Start a session to chat…'}
                className="h-9 flex-1 rounded-md border border-line bg-white px-3 text-[12.5px] text-ink placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-[3px] focus:ring-brand-600/15 disabled:bg-canvas disabled:text-ink-400"
              />
              <Button type="submit" size="md" disabled={!active || !input.trim()} loading={sending} rightIcon={<Send className="h-3.5 w-3.5" />}>Send</Button>
            </form>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
              {micError ? (
                <span className="flex items-center gap-1 font-medium text-red-600">
                  <AlertTriangle className="h-3 w-3 shrink-0" /> {micError}
                </span>
              ) : listening ? (
                <span className="flex items-center gap-1 text-red-600">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                  {handsFree ? 'Listening… speak now' : 'Recording…'} {recordSeconds}s / {MAX_RECORDING_SECONDS}s – click the mic to stop
                </span>
              ) : transcribing ? (
                <span className="flex items-center gap-1 text-brand-700">
                  <Loader2 className="h-3 w-3 animate-spin" /> Transcribing with Sarvam Saaras…
                </span>
              ) : (
                <span className="text-ink-400">Microphone audio (max {MAX_RECORDING_SECONDS}s) is transcribed by Sarvam Saaras.</span>
              )}
              <label className="flex cursor-pointer items-center gap-1.5 text-ink-500">
                <input
                  type="checkbox"
                  checked={handsFree}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setHandsFree(next);
                    handsFreeRef.current = next;
                    if (next && active && !listening && !speaking) void startListening();
                    if (!next && listening) stopListening();
                  }}
                  className="h-3 w-3 accent-brand-600"
                />
                Hands-free (auto mic &amp; send)
              </label>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
