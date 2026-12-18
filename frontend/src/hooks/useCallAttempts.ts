import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

export interface CallAttempt {
  attempt_id: string;
  interaction_id?: string;
  attempted_at?: string;
  start_datetime?: string;
  end_datetime?: string;
  connectivity_status?: string;
  failure_reason?: string;
  user_contact_masked?: string;
  duration_in_seconds?: number;
  ended_by?: string;
  language_name?: string;
  channel_direction?: string;
}

export interface UseCallAttemptsResult {
  attempts: CallAttempt[];
  error: string | null;
  refresh: () => void;
}

/**
 * Polls Sarvam's attempt list. Attempts land before the full interaction record,
 * so the console can show a call that just ended while its transcript is still processing.
 */
export function useCallAttempts(hours = 24, refreshMs?: number, enabled = true): UseCallAttemptsResult {
  const [attempts, setAttempts] = useState<CallAttempt[]>([]);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchAttempts = useCallback(async () => {
    if (!enabled) return;
    try {
      const resp = await api.get(`/analytics/call-attempts?hours=${hours}&limit=20`);
      const raw = resp.data;
      const items: CallAttempt[] = Array.isArray(raw) ? raw : raw.items || raw.attempts || raw.data || [];
      setAttempts(items);
      setError(null);
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Attempt feed unavailable.');
    }
  }, [hours, enabled]);

  useEffect(() => {
    void fetchAttempts();
  }, [fetchAttempts]);

  useEffect(() => {
    if (!refreshMs || !enabled) return;
    timer.current = setInterval(() => void fetchAttempts(), refreshMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [refreshMs, enabled, fetchAttempts]);

  return { attempts, error, refresh: () => void fetchAttempts() };
}
