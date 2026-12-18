import React, { useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  FileText,
  Languages,
  Loader2,
  Pause,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  Play,
  Sparkles,
  User,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import api from '../../services/api';
import type { AnalyticsCall } from '../../hooks/useCallLogs';
import { apiErrorMessage, apiUrl, formatDate, formatDuration, formatTime } from '../../lib/utils';
import { cn } from '../../lib/utils';

/* ── Status ─────────────────────────────────────────────────────────────── */

const statusConfig: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: <CheckCircle className="h-3 w-3" /> },
  ringing: { label: 'Ringing', className: 'bg-amber-50 text-amber-700 border-amber-100', icon: <Phone className="h-3 w-3 animate-pulse" /> },
  in_progress: { label: 'Live', className: 'bg-blue-50 text-blue-700 border-blue-100', icon: <Activity className="h-3 w-3 animate-pulse" /> },
  failed: { label: 'Failed', className: 'bg-red-50 text-red-700 border-red-100', icon: <XCircle className="h-3 w-3" /> },
  no_answer: { label: 'No answer', className: 'bg-ink-50 text-ink-600 border-ink-100', icon: <PhoneMissed className="h-3 w-3" /> },
  busy: { label: 'Busy', className: 'bg-orange-50 text-orange-700 border-orange-100', icon: <PhoneIncoming className="h-3 w-3" /> },
  unknown: { label: 'Unknown', className: 'bg-ink-50 text-ink-500 border-ink-100', icon: <AlertCircle className="h-3 w-3" /> },
};

export const CallStatusPill: React.FC<{ status: string }> = ({ status }) => {
  const cfg = statusConfig[status] ?? statusConfig.unknown;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold', cfg.className)}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
};

/* ── Audio player ──────────────────────────────────────────────────────── */

const AudioPlayerBar: React.FC<{ audioUrl: string; duration?: number }> = ({ audioUrl, duration: defaultDuration }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(defaultDuration || 0);
  const [rate, setRate] = useState(1);
  const [loadError, setLoadError] = useState(false);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setLoadError(true));
    }
  };

  const cycleRate = () => {
    const rates = [1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-canvas/50 p-3 sm:flex-row">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onTimeUpdate={() => audioRef.current && setCurrentTime(audioRef.current.currentTime)}
        onLoadedMetadata={() => audioRef.current?.duration && setDuration(audioRef.current.duration)}
        onEnded={() => { setIsPlaying(false); setCurrentTime(0); }}
        onError={() => setLoadError(true)}
      />
      <button
        onClick={togglePlay}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-600 text-white hover:bg-brand-700"
        aria-label={isPlaying ? 'Pause recording' : 'Play recording'}
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5 fill-white" /> : <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />}
      </button>

      <div className="flex w-full flex-1 items-center gap-2">
        <span className="num w-9 text-right font-mono text-[10px] text-ink-500">{formatDuration(currentTime)}</span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={currentTime}
          onChange={(e) => {
            const val = parseFloat(e.target.value);
            setCurrentTime(val);
            if (audioRef.current) audioRef.current.currentTime = val;
          }}
          className="h-1 flex-1 cursor-pointer accent-brand-600"
          aria-label="Seek recording"
        />
        <span className="num w-9 font-mono text-[10px] text-ink-400">{formatDuration(duration)}</span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button onClick={cycleRate} className="rounded border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-600 hover:bg-ink-50">
          {rate}×
        </button>
        <a href={audioUrl} download="call_recording.wav" className="rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700" title="Download recording">
          <Download className="h-3.5 w-3.5" />
        </a>
      </div>
      {loadError && <span className="text-[10px] text-red-600">Recording unavailable</span>}
    </div>
  );
};

/* ── Call card ─────────────────────────────────────────────────────────── */

export const CallLogCard: React.FC<{ log: AnalyticsCall; isLive?: boolean }> = ({ log, isLive }) => {
  const [expanded, setExpanded] = useState(false);
  const [transcriptTab, setTranscriptTab] = useState<'original' | 'translated'>('original');
  const [copied, setCopied] = useState(false);
  const [showPlayer, setShowPlayer] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loadingRecording, setLoadingRecording] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);

  const turns =
    transcriptTab === 'translated' && log.translate_transcript?.length
      ? log.translate_transcript
      : log.original_transcript ?? [];
  const hasTranscripts = (log.original_transcript?.length ?? 0) > 0 || (log.translate_transcript?.length ?? 0) > 0;

  const copyTranscript = () => {
    if (!turns.length) return;
    navigator.clipboard.writeText(turns.map((t) => `${t.role.toUpperCase()}: ${t.text}`).join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const openRecording = async () => {
    if (audioUrl) {
      setShowPlayer((p) => !p);
      return;
    }
    setLoadingRecording(true);
    setRecordingError(null);
    try {
      const resp = await api.get(`/analytics/call-logs/${log.interaction_id}/recording`);
      const streamPath = resp.data?.proxy_stream_url as string | undefined;
      if (!streamPath) throw new Error('No recording stream was returned.');
      setAudioUrl(apiUrl(streamPath));
      setShowPlayer(true);
    } catch (err) {
      setRecordingError(apiErrorMessage(err, 'Recording is not available for this call.'));
    } finally {
      setLoadingRecording(false);
    }
  };

  return (
    <div className={cn('rounded-xl border bg-white transition-colors', isLive ? 'border-blue-200 ring-1 ring-blue-100' : 'border-line hover:border-ink-200')}>
      <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
              log.status === 'completed' && 'border-emerald-100 bg-emerald-50 text-emerald-600',
              log.status === 'in_progress' && 'border-blue-200 bg-blue-50 text-blue-600',
              log.status === 'ringing' && 'border-amber-100 bg-amber-50 text-amber-600',
              log.status === 'failed' && 'border-red-100 bg-red-50 text-red-600',
              (log.status === 'no_answer' || log.status === 'busy' || log.status === 'unknown') && 'border-line bg-canvas text-ink-400',
            )}
          >
            {log.status === 'in_progress' ? <Activity className="h-4 w-4 animate-pulse" /> : log.status === 'completed' ? <PhoneOff className="h-4 w-4" /> : log.status === 'ringing' ? <PhoneCall className="h-4 w-4" /> : <PhoneMissed className="h-4 w-4" />}
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-ink-900">{log.to_number || 'Unknown recipient'}</span>
              {log.user_name && (
                <span className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2 py-0.5 text-[10px] text-ink-600">
                  <User className="h-2.5 w-2.5" /> {log.user_name}
                </span>
              )}
              {isLive && (
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-blue-700">
                  <span className="h-1 w-1 rounded-full bg-blue-500" /> Live
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-muted">
              <span className="flex items-center gap-1 font-medium text-brand-700">
                <Building2 className="h-3 w-3" /> {log.agent_name || 'Voice agent'}
              </span>
              <span>·</span>
              <span className="flex items-center gap-1"><Languages className="h-3 w-3" /> {log.language || 'Hindi'}</span>
              <span>·</span>
              <span className="num font-mono">{formatDate(log.start_time)} {formatTime(log.start_time)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div className="flex flex-col gap-1 sm:items-end">
            <div className="flex items-center gap-2">
              <CallStatusPill status={log.status} />
              {log.duration_seconds !== undefined && (
                <span className="num flex items-center gap-1 rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-600">
                  <Clock className="h-2.5 w-2.5 text-amber-500" /> {formatDuration(log.duration_seconds)}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] text-ink-400">
              {log.ended_by && (
                <span className="rounded border border-line bg-white px-1.5 py-0.5">
                  {log.ended_by === 'AGENT_ENDS' ? 'Agent ended' : log.ended_by === 'USER_ENDS' ? 'Customer hung up' : log.ended_by}
                </span>
              )}
              {log.avg_agent_latency !== undefined && (
                <span className="flex items-center gap-0.5 rounded border border-cyan-100 bg-cyan-50 px-1.5 py-0.5 text-cyan-700">
                  <Zap className="h-2.5 w-2.5" /> {log.avg_agent_latency}s latency
                </span>
              )}
              {log.channel_direction && <span className="capitalize">{log.channel_direction}</span>}
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:ml-2">
            {log.interaction_id && (
              <button
                onClick={() => void openRecording()}
                disabled={loadingRecording}
                className={cn(
                  'flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[10.5px] font-medium transition-colors',
                  showPlayer ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink-600 hover:bg-ink-50',
                )}
              >
                {loadingRecording ? <Loader2 className="h-3 w-3 animate-spin" /> : <Volume2 className="h-3 w-3" />} Recording
              </button>
            )}
            {hasTranscripts && (
              <button
                onClick={() => setExpanded((e) => !e)}
                className={cn(
                  'flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[10.5px] font-medium transition-colors',
                  expanded ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink-600 hover:bg-ink-50',
                )}
              >
                <FileText className="h-3 w-3" /> Transcript ({turns.length})
                {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {recordingError && (
        <div className="mx-4 mb-3 flex items-center gap-1.5 rounded-md border border-amber-100 bg-amber-50 px-2.5 py-1.5 text-[10.5px] text-amber-800">
          <AlertCircle className="h-3 w-3" /> {recordingError}
        </div>
      )}

      {showPlayer && audioUrl && (
        <div className="border-t border-line px-4 py-3">
          <AudioPlayerBar audioUrl={audioUrl} duration={log.duration_seconds} />
        </div>
      )}

      {log.call_summary && (
        <div className="mx-4 mb-3 flex items-start gap-2 rounded-lg border border-brand-100 bg-brand-50/50 p-3 text-[11.5px]">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
          <div>
            <span className="font-semibold text-brand-800">AI summary:</span>{' '}
            <span className="leading-relaxed text-ink-700">{log.call_summary}</span>
            {log.call_disposition && (
              <span className="ml-2 inline-block rounded border border-brand-200 bg-white px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-brand-700">
                {log.call_disposition.replace(/_/g, ' ')}
              </span>
            )}
          </div>
        </div>
      )}

      {expanded && hasTranscripts && (
        <div className="space-y-3 border-t border-line px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 rounded-md border border-line bg-canvas p-0.5">
              <button
                onClick={() => setTranscriptTab('original')}
                className={cn('rounded px-2.5 py-1 text-[10.5px] font-medium', transcriptTab === 'original' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800')}
              >
                Original ({log.language || 'Local'})
              </button>
              {(log.translate_transcript?.length ?? 0) > 0 && (
                <button
                  onClick={() => setTranscriptTab('translated')}
                  className={cn('rounded px-2.5 py-1 text-[10.5px] font-medium', transcriptTab === 'translated' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800')}
                >
                  English translation
                </button>
              )}
            </div>
            <button onClick={copyTranscript} className="flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 text-[10px] font-medium text-ink-500 hover:text-ink-800">
              {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy transcript'}
            </button>
          </div>

          <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-lg border border-line bg-canvas/40 p-3">
            {turns.map((turn, i) => (
              <div key={i} className={cn('flex', turn.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-md rounded-lg border px-3 py-2 text-[11.5px] leading-relaxed', turn.role === 'agent' ? 'rounded-tl-sm border-brand-100 bg-white text-ink-700' : 'rounded-tr-sm border-line bg-ink-50 text-ink-700')}>
                  <div className="mb-0.5 flex items-center justify-between gap-3">
                    <span className="text-[9px] font-semibold uppercase tracking-wide text-ink-400">
                      {turn.role === 'agent' ? 'AI agent' : 'Customer'}
                    </span>
                    <span className="font-mono text-[8.5px] text-ink-300">#{i + 1}</span>
                  </div>
                  {turn.text}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {log.failure_reason && (
        <div className="mx-4 mb-3 flex items-center gap-1.5 rounded-md border border-red-100 bg-red-50 px-2.5 py-1.5 text-[10.5px] text-red-700">
          <AlertCircle className="h-3 w-3" /> Failure reason: {log.failure_reason}
        </div>
      )}
    </div>
  );
};

/* kept for pages that link out to the recording proxy directly */
export const RecordingLink: React.FC<{ url: string }> = ({ url }) => (
  <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600">
    Open recording <ArrowUpRight className="h-3 w-3" />
  </a>
);
