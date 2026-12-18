import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

export interface TranscriptTurn {
  role: 'agent' | 'user';
  text: string;
  timestamp?: string;
}

export type CallStatus =
  | 'completed'
  | 'in_progress'
  | 'ringing'
  | 'failed'
  | 'no_answer'
  | 'busy'
  | 'unknown';

export interface AnalyticsCall {
  interaction_id: string;
  status: CallStatus;
  start_time: string;
  end_time?: string;
  duration_seconds?: number;
  to_number?: string;
  from_number?: string;
  agent_name?: string;
  language?: string;
  original_transcript?: TranscriptTurn[];
  translate_transcript?: TranscriptTurn[];
  call_summary?: string;
  call_disposition?: string;
  ended_by?: string;
  failure_reason?: string;
  num_messages?: number;
  channel_direction?: string;
  job_id?: string;
  avg_agent_latency?: number;
  avg_user_latency?: number;
  user_name?: string;
  service_provider?: string;
}

const parseTurns = (raw: unknown): TranscriptTurn[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((t: unknown) => {
      const turn = t as Record<string, unknown>;
      return {
        role: (String(turn.role || turn.speaker || 'agent').toLowerCase().includes('user') ? 'user' : 'agent') as
          | 'agent'
          | 'user',
        text: String(turn.text || turn.content || turn.message || ''),
        timestamp: turn.timestamp ? String(turn.timestamp) : undefined,
      };
    })
    .filter((t) => t.text.trim().length > 0);
};

const mapCall = (r: Record<string, unknown>): AnalyticsCall => {
  let status: CallStatus = 'completed';
  const failureReason = String(r.failure_reason || '').toUpperCase();

  if (failureReason && failureReason !== 'NO_FAILURE_REASON') {
    if (failureReason.includes('NO_ANSWER') || failureReason.includes('TIMEOUT')) status = 'no_answer';
    else if (failureReason.includes('BUSY')) status = 'busy';
    else status = 'failed';
  } else if (!r.end_datetime && !r.duration_in_seconds) {
    status = 'in_progress';
  }

  const agentVars = (r.agent_variables || {}) as Record<string, unknown>;
  const interactionId = String(r.interaction_id || '');

  return {
    interaction_id: interactionId,
    status,
    start_time: String(r.start_datetime || r.attempted_at || ''),
    end_time: r.end_datetime ? String(r.end_datetime) : undefined,
    duration_seconds: r.duration_in_seconds ? Math.round(Number(r.duration_in_seconds)) : undefined,
    to_number: String(r.user_contact || r.user_contact_masked || ''),
    from_number: String(r.bot_contact_identifier || ''),
    agent_name: agentVars.serviceProviderName
      ? `${agentVars.serviceProviderName} Agent`
      : r.agent_name
        ? String(r.agent_name)
        : 'Voice Agent',
    language: String(r.language_name || 'Hindi'),
    original_transcript: parseTurns(r.original_transcript || r.transcript),
    translate_transcript: parseTurns(r.translate_transcript),
    call_summary: agentVars.call_summary ? String(agentVars.call_summary) : undefined,
    call_disposition: agentVars.call_disposition ? String(agentVars.call_disposition) : undefined,
    ended_by: r.ended_by ? String(r.ended_by) : undefined,
    failure_reason: r.failure_reason && r.failure_reason !== 'NO_FAILURE_REASON' ? String(r.failure_reason) : undefined,
    num_messages: r.num_messages ? Number(r.num_messages) : undefined,
    channel_direction: r.channel_direction ? String(r.channel_direction) : 'outbound',
    job_id: r.job_id ? String(r.job_id) : undefined,
    avg_agent_latency: r.average_agent_response_time_in_seconds
      ? Number(r.average_agent_response_time_in_seconds)
      : undefined,
    avg_user_latency: r.average_user_response_time_in_seconds
      ? Number(r.average_user_response_time_in_seconds)
      : undefined,
    user_name: agentVars.userName ? String(agentVars.userName) : undefined,
    service_provider: agentVars.serviceProviderName ? String(agentVars.serviceProviderName) : undefined,
  };
};

export interface UseCallLogsOptions {
  hours?: number;
  includeTranscript?: boolean;
  limit?: number;
  autoRefreshMs?: number;
  enabled?: boolean;
}

export interface UseCallLogsResult {
  calls: AnalyticsCall[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => void;
}

/** Fetches live interactions from the existing Sarvam analytics proxy (`/analytics/call-logs`). */
export function useCallLogs(options: UseCallLogsOptions = {}): UseCallLogsResult {
  const { hours = 24, includeTranscript = true, limit = 100, autoRefreshMs, enabled = true } = options;
  const [calls, setCalls] = useState<AnalyticsCall[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchCalls = useCallback(async () => {
    if (!enabled) return;
    try {
      const resp = await api.get(
        `/analytics/call-logs?hours=${hours}&include_transcript=${includeTranscript}&limit=${limit}`,
      );
      const data = resp.data;
      const rawList: Record<string, unknown>[] = Array.isArray(data)
        ? data
        : data.items || data.interactions || data.data || [];
      setCalls(rawList.map(mapCall));
      setError(null);
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Analytics API unavailable. Connect the backend to load live call data.');
      setCalls([]);
    } finally {
      setLoading(false);
      setLastUpdated(new Date());
    }
  }, [hours, includeTranscript, limit, enabled]);

  useEffect(() => {
    setLoading(true);
    void fetchCalls();
  }, [fetchCalls]);

  useEffect(() => {
    if (!autoRefreshMs || !enabled) return;
    timer.current = setInterval(() => void fetchCalls(), autoRefreshMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [autoRefreshMs, enabled, fetchCalls]);

  return { calls, loading, error, lastUpdated, refresh: () => void fetchCalls() };
}
