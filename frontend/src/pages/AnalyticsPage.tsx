import React, { useMemo, useState } from 'react';
import { Activity, AlertCircle, BarChart3, Bot, CheckCircle2, Clock3, Download, Languages, PhoneCall } from 'lucide-react';
import { useCallLogs } from '../hooks/useCallLogs';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Select } from '../components/ui/Form';
import { EmptyState } from '../components/ui/EmptyState';
import { Progress } from '../components/ui/Progress';
import { UsageChart } from '../components/ui/UsageChart';
import { StatCard } from '../components/ui/StatCard';
import { formatDuration } from '../lib/utils';

const RANGES = [
  { label: 'Last 24 hours', hours: 24 },
  { label: 'Last 7 days', hours: 168 },
  { label: 'Last 30 days', hours: 720 },
];

export const AnalyticsPage: React.FC = () => {
  const [hours, setHours] = useState(168);
  const { calls, loading, error, refresh } = useCallLogs({ hours, includeTranscript: false, limit: 200 });

  const completed = calls.filter((c) => c.status === 'completed');
  const failed = calls.filter((c) => ['failed', 'no_answer', 'busy'].includes(c.status));
  const live = calls.filter((c) => ['in_progress', 'ringing'].includes(c.status));
  const talkTime = calls.reduce((s, c) => s + (c.duration_seconds || 0), 0);
  const avgDuration = completed.length ? Math.round(completed.reduce((s, c) => s + (c.duration_seconds || 0), 0) / completed.length) : 0;
  const successRate = calls.length ? Math.round((completed.length / calls.length) * 100) : 0;

  const daily = useMemo(() => {
    const days = hours <= 24 ? 7 : hours <= 168 ? 7 : 30;
    const buckets = new Map<string, number>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      buckets.set(d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), 0);
    }
    calls.forEach((c) => {
      if (!c.start_time) return;
      const key = new Date(c.start_time).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
    });
    return Array.from(buckets.entries()).map(([label, value]) => ({ label, value }));
  }, [calls, hours]);

  const byAgent = useMemo(() => {
    const map = new Map<string, { calls: number; completed: number; duration: number }>();
    calls.forEach((c) => {
      const key = c.agent_name || 'Voice agent';
      const entry = map.get(key) ?? { calls: 0, completed: 0, duration: 0 };
      entry.calls += 1;
      if (c.status === 'completed') entry.completed += 1;
      entry.duration += c.duration_seconds || 0;
      map.set(key, entry);
    });
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v, success: Math.round((v.completed / v.calls) * 100) }))
      .sort((a, b) => b.calls - a.calls)
      .slice(0, 5);
  }, [calls]);

  const byLanguage = useMemo(() => {
    const map = new Map<string, number>();
    calls.forEach((c) => map.set(c.language || 'Unknown', (map.get(c.language || 'Unknown') ?? 0) + 1));
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [calls]);

  const outcomes = [
    { label: 'Completed', count: completed.length, tone: 'success' as const },
    { label: 'Unsuccessful', count: failed.length, tone: 'danger' as const },
    { label: 'Live', count: live.length, tone: 'brand' as const },
    { label: 'Other', count: Math.max(0, calls.length - completed.length - failed.length - live.length), tone: 'ink' as const },
  ];

  const exportCsv = () => {
    const header = 'interaction_id,to_number,agent,language,status,duration_seconds,start_time\n';
    const rows = calls
      .map((c) =>
        [c.interaction_id, c.to_number, c.agent_name, c.language, c.status, c.duration_seconds ?? '', c.start_time]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows);
    link.download = `vayu_calls_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics"
        description="Call volume, outcomes and language mix across your voice agents."
        actions={
          <>
            <Select value={hours} onChange={(e) => setHours(Number(e.target.value))} className="h-9 w-36 text-xs" aria-label="Time range">
              {RANGES.map((r) => (
                <option key={r.hours} value={r.hours}>{r.label}</option>
              ))}
            </Select>
            <Button variant="outline" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportCsv} disabled={calls.length === 0}>
              Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Interactions" value={calls.length} hint={RANGES.find((r) => r.hours === hours)?.label} icon={<PhoneCall className="h-3.5 w-3.5" />} />
        <StatCard label="Success rate" value={`${successRate}%`} hint={`${completed.length} completed`} icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
        <StatCard label="Avg duration" value={formatDuration(avgDuration)} hint="Completed calls" icon={<Clock3 className="h-3.5 w-3.5" />} />
        <StatCard label="Talk time" value={`${Math.round(talkTime / 60)} min`} hint="Total conversation time" icon={<Activity className="h-3.5 w-3.5" />} />
      </div>

      {error ? (
        <EmptyState
          icon={<AlertCircle className="h-5 w-5" />}
          title="Analytics unavailable"
          description={error}
          action={<Button variant="outline" onClick={refresh}>Retry</Button>}
        />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Call volume</CardTitle>
                  <CardDescription>Interactions per day in the selected period.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {calls.length === 0 && !loading ? (
                  <EmptyState compact icon={<BarChart3 className="h-4 w-4" />} title="No calls to chart yet" description="Data appears as soon as your agents handle interactions." />
                ) : (
                  <UsageChart data={daily} height={210} />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Outcomes</CardTitle>
                  <CardDescription>Distribution of call results.</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3.5">
                {outcomes.map((o) => (
                  <div key={o.label}>
                    <div className="mb-1 flex items-center justify-between text-[11.5px]">
                      <span className="text-ink-600">{o.label}</span>
                      <span className="num font-medium text-ink-800">{o.count}</span>
                    </div>
                    <Progress value={calls.length ? (o.count / calls.length) * 100 : 0} max={100} size="sm" tone={o.tone} />
                  </div>
                ))}
                {calls.length === 0 && <p className="pt-1 text-center text-[11px] text-ink-400">No interactions in range.</p>}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>By agent</CardTitle>
                  <CardDescription>Most active agents in this period.</CardDescription>
                </div>
                <Bot className="h-4 w-4 text-ink-300" />
              </CardHeader>
              <CardContent className="space-y-3">
                {byAgent.length === 0 ? (
                  <p className="py-3 text-center text-[11px] text-ink-400">No agent activity yet.</p>
                ) : (
                  byAgent.map((a) => (
                    <div key={a.name}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11.5px] font-medium text-ink-700">{a.name}</p>
                        <span className="num shrink-0 text-[10.5px] text-muted">{a.calls} calls · {a.success}%</span>
                      </div>
                      <Progress className="mt-1" value={a.success} size="sm" tone={a.success >= 80 ? 'success' : 'brand'} />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Language mix</CardTitle>
                  <CardDescription>Which languages callers are using.</CardDescription>
                </div>
                <Languages className="h-4 w-4 text-ink-300" />
              </CardHeader>
              <CardContent className="space-y-3">
                {byLanguage.length === 0 ? (
                  <p className="py-3 text-center text-[11px] text-ink-400">No language data yet.</p>
                ) : (
                  byLanguage.map((l) => (
                    <div key={l.name}>
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="text-ink-600">{l.name}</span>
                        <span className="num font-medium text-ink-800">{l.count}</span>
                      </div>
                      <Progress className="mt-1" value={(l.count / calls.length) * 100} size="sm" tone="brand" />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
