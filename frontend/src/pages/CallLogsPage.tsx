import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Clock,
  Gauge,
  Loader2,
  Phone,
  PhoneCall,
  PhoneOff,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useCallLogs } from '../hooks/useCallLogs';
import { useCallAttempts } from '../hooks/useCallAttempts';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Form';
import { Tabs } from '../components/ui/Tabs';
import { EmptyState } from '../components/ui/EmptyState';
import { CallLogCard } from '../components/calls/CallLogCard';
import { formatDateTime, formatDuration } from '../lib/utils';

export const CallLogsPage: React.FC = () => {
  const [hours, setHours] = useState(24);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [query, setQuery] = useState('');

  const { calls, loading, error, refresh, lastUpdated } = useCallLogs({
    hours,
    includeTranscript: true,
    limit: 100,
    autoRefreshMs: autoRefresh ? 10000 : undefined,
  });
  const { attempts } = useCallAttempts(hours, autoRefresh ? 10000 : undefined);
  const pendingAttempts = attempts
    .filter((a) => !calls.some((c) => c.interaction_id && a.interaction_id && c.interaction_id === a.interaction_id))
    .slice(0, 5);

  const filtered = calls.filter((c) => {
    const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      c.to_number?.toLowerCase().includes(q) ||
      c.interaction_id?.toLowerCase().includes(q) ||
      c.user_name?.toLowerCase().includes(q) ||
      c.agent_name?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const live = calls.filter((c) => ['in_progress', 'ringing'].includes(c.status));
  const completed = calls.filter((c) => c.status === 'completed');
  const failed = calls.filter((c) => ['failed', 'no_answer', 'busy'].includes(c.status));
  const avgDuration = completed.length
    ? Math.round(completed.reduce((s, c) => s + (c.duration_seconds || 0), 0) / completed.length)
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Call history"
        description="Live interactions, recordings and dual-language transcripts from Sarvam Samvaad."
        actions={
          <>
            <Link to="/telephony">
              <Button variant="outline" leftIcon={<PhoneCall className="h-3.5 w-3.5" />}>Make outbound call</Button>
            </Link>
            <Select value={hours} onChange={(e) => setHours(Number(e.target.value))} className="h-9 w-32 text-xs" aria-label="Time range">
              <option value={1}>Last 1 hour</option>
              <option value={6}>Last 6 hours</option>
              <option value={24}>Last 24 hours</option>
              <option value={72}>Last 3 days</option>
              <option value={168}>Last 7 days</option>
            </Select>
            <Button
              variant={autoRefresh ? 'subtle' : 'outline'}
              size="md"
              onClick={() => setAutoRefresh((a) => !a)}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-spin' : ''}`} style={{ animationDuration: '3s' }} />}
            >
              {autoRefresh ? 'Live (10s)' : 'Paused'}
            </Button>
            <Button variant="outline" size="md" onClick={refresh} aria-label="Refresh calls">
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total interactions', value: calls.length, icon: Phone, tone: 'text-brand-600 bg-brand-50 border-brand-100' },
          { label: 'Completed', value: completed.length, icon: PhoneOff, tone: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
          { label: 'Avg call duration', value: formatDuration(avgDuration), icon: Clock, tone: 'text-amber-600 bg-amber-50 border-amber-100' },
          { label: 'Success rate', value: calls.length ? `${Math.round((completed.length / calls.length) * 100)}%` : '—', icon: Gauge, tone: 'text-cyan-600 bg-cyan-50 border-cyan-100' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="flex items-center justify-between rounded-lg border border-line bg-white px-4 py-3">
              <div>
                <p className="text-[11px] text-muted">{k.label}</p>
                <p className="num mt-0.5 text-lg font-semibold text-ink-900">{k.value}</p>
              </div>
              <span className={`flex h-8 w-8 items-center justify-center rounded-md border ${k.tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
          );
        })}
      </div>

      {live.length > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-500" />
          </span>
          <div>
            <p className="text-[12px] font-semibold text-blue-800">{live.length} call{live.length > 1 ? 's' : ''} currently active</p>
            <p className="text-[10.5px] text-blue-700/70">Audio and transcripts become available when the call ends.</p>
          </div>
        </div>
      )}

      {pendingAttempts.length > 0 && (
        <div className="rounded-lg border border-dashed border-ink-200 bg-canvas/50 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-700">
              <Loader2 className="h-3 w-3 animate-spin text-ink-400" />
              {pendingAttempts.length} recent call{pendingAttempts.length > 1 ? 's' : ''} awaiting details
            </p>
            <p className="text-[10px] text-ink-400">Sarvam finishes transcripts and analysis after the call ends – usually under a minute.</p>
          </div>
          <div className="mt-2 divide-y divide-line">
            {pendingAttempts.map((a) => (
              <div key={a.attempt_id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-[11px]">
                <span className="font-mono text-ink-700">{a.user_contact_masked || 'Unknown number'}</span>
                <span className="flex items-center gap-2 text-ink-400">
                  {a.language_name && <span>{a.language_name}</span>}
                  <span>{a.attempted_at ? formatDateTime(a.attempted_at) : 'just now'}</span>
                  <span className="num">{formatDuration(a.duration_in_seconds)}</span>
                </span>
                <Badge variant={a.connectivity_status === 'connected' ? 'success' : a.failure_reason && a.failure_reason !== 'NO_FAILURE_REASON' ? 'warning' : 'neutral'} dot>
                  {a.connectivity_status || (a.failure_reason && a.failure_reason !== 'NO_FAILURE_REASON' ? a.failure_reason : 'processing')}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search number, name or interaction…"
            className="h-9 pl-8 text-xs"
          />
        </div>
        <Tabs
          variant="pill"
          value={filterStatus}
          onChange={setFilterStatus}
          items={[
            { id: 'all', label: 'All', count: calls.length },
            { id: 'completed', label: 'Completed' },
            { id: 'in_progress', label: 'Live' },
            { id: 'no_answer', label: 'No answer' },
            { id: 'failed', label: 'Failed' },
          ]}
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          <p className="text-[12px] text-muted">Fetching interactions from Sarvam analytics…</p>
        </div>
      ) : error ? (
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="Could not load call history"
          description={error}
          action={<Button variant="outline" onClick={refresh}>Retry</Button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<PhoneOff className="h-5 w-5" />}
          title={calls.length === 0 ? 'No calls in this period' : 'No calls match these filters'}
          description={
            calls.length === 0
              ? 'Place an outbound call or receive an inbound call, and the interaction will appear here with its transcript and recording.'
              : 'Try a different search term or status filter.'
          }
          action={<Link to="/telephony"><Button leftIcon={<Phone className="h-4 w-4" />}>Make a call</Button></Link>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((call) => (
            <CallLogCard key={call.interaction_id} log={call} isLive={['in_progress', 'ringing'].includes(call.status)} />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[10.5px] text-ink-400">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="h-3 w-3 text-emerald-500" /> Connected to Sarvam Samvaad telephony & analytics
          {failed.length > 0 && <Badge variant="neutral" className="ml-1">{failed.length} unsuccessful</Badge>}
        </span>
        {lastUpdated && <span>Last updated {lastUpdated.toLocaleTimeString('en-IN')}</span>}
      </div>
    </div>
  );
};

export default CallLogsPage;
