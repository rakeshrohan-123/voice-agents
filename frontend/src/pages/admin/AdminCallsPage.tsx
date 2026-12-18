import React, { useState } from 'react';
import { Activity, Download, PhoneCall, RefreshCw, Search } from 'lucide-react';
import { useCallLogs, type AnalyticsCall } from '../../hooks/useCallLogs';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Form';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { Tabs } from '../../components/ui/Tabs';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import { CallLogCard, CallStatusPill } from '../../components/calls/CallLogCard';
import { formatDateTime, formatDuration } from '../../lib/utils';

export const AdminCallsPage: React.FC = () => {
  const [hours, setHours] = useState(24);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [inspect, setInspect] = useState<AnalyticsCall | null>(null);
  const { calls, loading, error, refresh, lastUpdated } = useCallLogs({ hours, includeTranscript: true, limit: 100 });

  const filtered = calls.filter((c) => {
    const matchesStatus = status === 'all' || c.status === status;
    const q = query.toLowerCase();
    const matchesQuery = !q || c.to_number?.toLowerCase().includes(q) || c.agent_name?.toLowerCase().includes(q) || c.interaction_id?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const exportCsv = () => {
    const header = 'interaction_id,to,agent,language,status,duration,latency,start\n';
    const rows = filtered.map((c) => [c.interaction_id, c.to_number, c.agent_name, c.language, c.status, c.duration_seconds, c.avg_agent_latency, c.start_time].join(',')).join('\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows);
    link.download = 'vayu_platform_calls.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Call monitoring"
        description="Live and historical interactions across the platform from Sarvam analytics."
        actions={
          <>
            <Select value={hours} onChange={(e) => setHours(Number(e.target.value))} className="h-9 w-32 text-xs">
              <option value={1}>1 hour</option>
              <option value={24}>24 hours</option>
              <option value={168}>7 days</option>
            </Select>
            <Button variant="outline" onClick={refresh} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0} leftIcon={<Download className="h-3.5 w-3.5" />}>Export</Button>
          </>
        }
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search number, agent or interaction…" className="h-9 pl-8 text-xs" />
        </div>
        <Tabs
          variant="pill"
          value={status}
          onChange={setStatus}
          items={[
            { id: 'all', label: 'All', count: calls.length },
            { id: 'completed', label: 'Completed' },
            { id: 'in_progress', label: 'Live' },
            { id: 'failed', label: 'Failed' },
            { id: 'no_answer', label: 'No answer' },
          ]}
        />
        {lastUpdated && <span className="text-[10px] text-ink-400 sm:ml-auto">Updated {lastUpdated.toLocaleTimeString('en-IN')}</span>}
      </div>

      <Card>
        {error ? (
          <div className="p-5">
            <EmptyState compact icon={<Activity className="h-4 w-4" />} title="Analytics unavailable" description={error} action={<Button variant="outline" size="sm" onClick={refresh}>Retry</Button>} />
          </div>
        ) : filtered.length === 0 && !loading ? (
          <div className="p-5">
            <EmptyState compact icon={<PhoneCall className="h-4 w-4" />} title="No calls in this period" description="Interactions appear here when agents handle calls." />
          </div>
        ) : (
          <DataTable<AnalyticsCall>
            rows={filtered}
            rowKey={(c) => c.interaction_id}
            onRowClick={(c) => setInspect(c)}
            columns={[
              { key: 'to', header: 'Customer', render: (c) => <span className="font-mono text-[11px] text-ink-800">{c.to_number || 'Unknown'}</span> },
              { key: 'agent', header: 'Agent', render: (c) => <span className="text-[11px] text-ink-600">{c.agent_name}</span> },
              { key: 'lang', header: 'Language', render: (c) => <span className="text-[10.5px] text-muted">{c.language}</span> },
              { key: 'status', header: 'Status', render: (c) => <CallStatusPill status={c.status} /> },
              { key: 'duration', header: 'Duration', render: (c) => <span className="num text-[11px]">{formatDuration(c.duration_seconds)}</span> },
              { key: 'latency', header: 'Latency', render: (c) => <span className="num text-[11px] text-muted">{c.avg_agent_latency ? `${c.avg_agent_latency}s` : '—'}</span> },
              { key: 'start', header: 'Started', render: (c) => <span className="whitespace-nowrap text-[10.5px] text-muted">{formatDateTime(c.start_time)}</span> },
            ]}
          />
        )}
      </Card>

      <Modal open={!!inspect} onClose={() => setInspect(null)} title="Interaction detail" description={inspect?.interaction_id} size="lg">
        {inspect && <CallLogCard log={inspect} />}
      </Modal>
    </div>
  );
};
