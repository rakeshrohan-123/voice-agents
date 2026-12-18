import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock3,
  Gauge,
  PhoneCall,
  PhoneForwarded,
  Plus,
  Sparkles,
  Upload,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAgents } from '../context/AgentsContext';
import { useCallLogs } from '../hooks/useCallLogs';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Progress } from '../components/ui/Progress';
import { UsageChart } from '../components/ui/UsageChart';
import { AgentStatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { TBody, TD, TH, THead, TR, Table } from '../components/ui/Table';
import { languageName } from '../lib/constants';
import { formatDuration, formatTime, relativeTime } from '../lib/utils';
import type { AnalyticsCall } from '../hooks/useCallLogs';

const statusVariant = (status: AnalyticsCall['status']) =>
  status === 'completed' ? 'success' : status === 'in_progress' || status === 'ringing' ? 'info' : status === 'busy' ? 'warning' : 'danger';

export const DashboardOverview: React.FC = () => {
  const { user } = useAuth();
  const { agents } = useAgents();
  const { calls, loading, error, refresh } = useCallLogs({ hours: 168, limit: 100, autoRefreshMs: 30000 });

  const activeAgents = agents.filter((a) => a.status === 'active').length;
  const totals = useMemo(() => {
    const totalCalls = agents.reduce((s, a) => s + a.totalCalls, 0);
    const weightedSuccess = agents.reduce((s, a) => s + a.successRate * a.totalCalls, 0);
    const weightedDuration = agents.reduce((s, a) => s + a.avgDuration * a.totalCalls, 0);
    const successRate = totalCalls ? Math.round(weightedSuccess / totalCalls) : 0;
    const avgDuration = totalCalls ? Math.round(weightedDuration / totalCalls) : 0;
    return { totalCalls, successRate, avgDuration };
  }, [agents]);

  const recentAgents = useMemo(
    () => [...agents].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 4),
    [agents],
  );

  const performance = useMemo(
    () => [...agents].filter((a) => a.totalCalls > 0).sort((a, b) => b.totalCalls - a.totalCalls).slice(0, 4),
    [agents],
  );

  const chartData = useMemo(() => {
    const days: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const count = calls.filter((c) => c.start_time && new Date(c.start_time).toDateString() === key).length;
      days.push({ label: d.toLocaleDateString('en-IN', { weekday: 'short' }), value: count });
    }
    return days;
  }, [calls]);

  const recentCalls = calls.slice(0, 5);
  const quotaPct = user && user.minutesLimit !== -1 ? Math.round((user.minutesUsed / user.minutesLimit) * 100) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${user?.name?.split(' ')[0] || 'there'}`}
        description={`Overview of ${user?.company || 'your workspace'} · voice operations, agent health and usage.`}
        actions={
          <>
            <Button variant="outline" size="md" onClick={refresh} leftIcon={<Activity className="h-3.5 w-3.5" />}>
              Refresh
            </Button>
            <Link to="/agents/new">
              <Button leftIcon={<Plus className="h-4 w-4" />}>Create agent</Button>
            </Link>
          </>
        }
      />

      {/* KPI row */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total agents" value={agents.length} hint="Across this workspace" icon={<Bot className="h-3.5 w-3.5" />} />
        <StatCard
          label="Active agents"
          value={activeAgents}
          hint={`${agents.length - activeAgents} draft or paused`}
          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
        />
        <StatCard label="Total calls" value={totals.totalCalls.toLocaleString('en-IN')} hint="Lifetime across agents" icon={<PhoneCall className="h-3.5 w-3.5" />} />
        <StatCard
          label="Successful calls"
          value={Math.round((totals.totalCalls * totals.successRate) / 100).toLocaleString('en-IN')}
          hint={`${totals.successRate}% success rate`}
          icon={<Gauge className="h-3.5 w-3.5" />}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Avg call duration" value={formatDuration(totals.avgDuration)} hint="Across connected calls" icon={<Clock3 className="h-3.5 w-3.5" />} />
        <StatCard
          label="Minutes consumed"
          value={`${user?.minutesUsed ?? 0} min`}
          hint={user?.minutesLimit === -1 ? 'Unlimited plan' : `of ${user?.minutesLimit ?? 0} this cycle`}
          icon={<PhoneForwarded className="h-3.5 w-3.5" />}
        />
        <StatCard label="Remaining credits" value={user?.credits ?? 0} hint="Voice credits available" icon={<Wallet className="h-3.5 w-3.5" />} />
        <StatCard
          label="Plan"
          value={<span className="capitalize">{user?.plan ?? 'trial'}</span>}
          hint={user?.minutesLimit === -1 ? 'Unlimited minutes' : `${Math.max(0, (user?.minutesLimit ?? 0) - (user?.minutesUsed ?? 0))} min left`}
          icon={<Sparkles className="h-3.5 w-3.5" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-2">
          {/* Usage chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Call volume</CardTitle>
                <CardDescription>Interactions from the last 7 days, straight from Sarvam analytics.</CardDescription>
              </div>
              <Badge variant={loading ? 'neutral' : error ? 'warning' : 'success'} dot>
                {loading ? 'Loading…' : error ? 'Analytics offline' : 'Live'}
              </Badge>
            </CardHeader>
            <CardContent>
              {error ? (
                <EmptyState
                  compact
                  icon={<Activity className="h-4 w-4" />}
                  title="Call analytics unavailable"
                  description={error}
                  action={<Button variant="outline" size="sm" onClick={refresh}>Retry</Button>}
                />
              ) : calls.length === 0 && !loading ? (
                <EmptyState
                  compact
                  icon={<PhoneCall className="h-4 w-4" />}
                  title="No calls in the last 7 days"
                  description="Dispatch a test call from Phone Numbers, or run a campaign to see activity here."
                  action={<Link to="/telephony"><Button variant="outline" size="sm">Make a test call</Button></Link>}
                />
              ) : (
                <UsageChart data={chartData} height={190} valueFormatter={(v) => `${v} calls`} />
              )}
            </CardContent>
          </Card>

          {/* Recent calls */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent calls</CardTitle>
                <CardDescription>Latest interactions with transcripts and recordings.</CardDescription>
              </div>
              <Link to="/call-logs" className="flex items-center gap-0.5 text-xs font-medium text-brand-600 hover:text-brand-700">
                View all <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            {recentCalls.length === 0 ? (
              <CardContent>
                <EmptyState
                  compact
                  icon={<PhoneCall className="h-4 w-4" />}
                  title={loading ? 'Loading calls…' : 'No recent calls'}
                  description={loading ? 'Fetching live interactions from the analytics API.' : 'Calls will appear here once your agents start handling conversations.'}
                />
              </CardContent>
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Customer</TH>
                    <TH>Agent</TH>
                    <TH>Duration</TH>
                    <TH>Status</TH>
                    <TH>Time</TH>
                  </tr>
                </THead>
                <TBody>
                  {recentCalls.map((call) => (
                    <TR key={call.interaction_id}>
                      <TD className="font-mono text-xs text-ink-800">{call.to_number || 'Unknown'}</TD>
                      <TD className="max-w-[180px] truncate text-xs">{call.agent_name}</TD>
                      <TD className="num text-xs">{formatDuration(call.duration_seconds)}</TD>
                      <TD>
                        <Badge variant={statusVariant(call.status)} dot className="capitalize">
                          {call.status.replace('_', ' ')}
                        </Badge>
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-muted">{formatTime(call.start_time)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Quick actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {[
                { to: '/agents/new', label: 'Create agent', icon: Bot },
                { to: '/knowledge', label: 'Upload knowledge', icon: Upload },
                { to: '/playground', label: 'Test agent', icon: Sparkles },
                { to: '/telephony', label: 'Configure telephony', icon: PhoneForwarded },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="group flex flex-col gap-2 rounded-lg border border-line bg-white p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <Icon className="h-4 w-4 text-ink-400 group-hover:text-brand-600" />
                    <span className="text-[12px] font-medium leading-snug text-ink-700 group-hover:text-brand-800">{action.label}</span>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          {/* Usage */}
          <Card>
            <CardHeader>
              <CardTitle>Usage this cycle</CardTitle>
              <Link to="/billing" className="text-xs font-medium text-brand-600 hover:text-brand-700">Manage</Link>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-muted">Voice minutes</span>
                  <span className="num font-medium text-ink-800">
                    {user?.minutesUsed ?? 0} / {user?.minutesLimit === -1 ? '∞' : user?.minutesLimit ?? 0}
                  </span>
                </div>
                <Progress value={quotaPct} tone={quotaPct > 85 ? 'warning' : 'brand'} />
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-center">
                <div>
                  <p className="num text-base font-semibold text-ink-900">{user?.credits ?? 0}</p>
                  <p className="text-[10.5px] text-muted">Credits left</p>
                </div>
                <div>
                  <p className="num text-base font-semibold text-ink-900">{activeAgents}</p>
                  <p className="text-[10.5px] text-muted">Agents live</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recently created agents */}
          <Card>
            <CardHeader>
              <CardTitle>Recently created agents</CardTitle>
              <Link to="/agents" className="text-xs font-medium text-brand-600 hover:text-brand-700">All agents</Link>
            </CardHeader>
            <div className="divide-y divide-line">
              {recentAgents.map((agent) => (
                <Link key={agent.id} to={`/agents/${agent.id}/edit`} className="flex items-center gap-3 px-5 py-3 hover:bg-canvas/60">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink-500">
                    <Bot className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium text-ink-800">{agent.name}</span>
                    <span className="block text-[10.5px] text-muted">
                      {languageName(agent.language)} · {relativeTime(agent.createdAt)}
                    </span>
                  </span>
                  <AgentStatusBadge status={agent.status} />
                </Link>
              ))}
            </div>
          </Card>

          {/* Agent performance */}
          <Card>
            <CardHeader>
              <CardTitle>Agent performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {performance.length === 0 ? (
                <p className="py-2 text-center text-xs text-muted">No completed calls yet.</p>
              ) : (
                performance.map((agent) => (
                  <div key={agent.id}>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-medium text-ink-700">{agent.name}</span>
                      <span className="num shrink-0 text-[11px] text-muted">{agent.successRate}%</span>
                    </div>
                    <Progress value={agent.successRate} size="sm" tone={agent.successRate >= 85 ? 'success' : agent.successRate >= 70 ? 'brand' : 'warning'} />
                    <p className="mt-1 text-[10px] text-ink-400">
                      {agent.totalCalls.toLocaleString('en-IN')} calls · {formatDuration(agent.avgDuration)} avg
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
