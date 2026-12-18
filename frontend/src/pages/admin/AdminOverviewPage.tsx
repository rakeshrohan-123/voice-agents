import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Bot,
  Building2,
  CreditCard,
  Gauge,
  PhoneCall,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useCallLogs } from '../../hooks/useCallLogs';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { UsageChart } from '../../components/ui/UsageChart';
import { Progress } from '../../components/ui/Progress';
import { DataTable } from '../../components/ui/Table';
import { Avatar } from '../../components/ui/Avatar';
import { PlanBadge, UserStatusBadge } from '../../components/admin/AdminBadges';
import { adminUsageSeries } from '../../lib/demo-data';
import { formatDate, formatNumber, relativeTime } from '../../lib/utils';

export const AdminOverviewPage: React.FC = () => {
  const { users, organizations, subscriptions, logs } = useAdminData();
  const { calls } = useCallLogs({ hours: 24, includeTranscript: false, limit: 100 });

  const activeUsers = users.filter((u) => u.status === 'active').length;
  const newUsers = users.filter((u) => Date.now() - +new Date(u.joinedAt) < 1000 * 60 * 60 * 24 * 30).length;
  const totalAgents = users.reduce((s, u) => s + u.agents, 0);
  const totalCalls = users.reduce((s, u) => s + u.calls, 0);
  const totalMinutes = users.reduce((s, u) => s + u.minutesUsed, 0);
  const revenue = subscriptions.reduce((s, x) => s + x.mrr, 0);
  const failedCalls = calls.filter((c) => ['failed', 'no_answer', 'busy'].includes(c.status)).length;

  const planCounts = (['enterprise', 'professional', 'starter', 'trial'] as const).map((plan) => ({
    plan,
    count: users.filter((u) => u.plan === plan).length,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin overview"
        description="Platform-wide activity across organizations, agents, telephony and revenue."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total users" value={users.length} hint="Registered accounts" icon={<Users className="h-3.5 w-3.5" />} />
        <StatCard label="Active users" value={activeUsers} hint="Not suspended" icon={<Activity className="h-3.5 w-3.5" />} />
        <StatCard label="New registrations" value={newUsers} delta={{ value: 'last 30 days', direction: 'up', positive: true }} icon={<UserPlus className="h-3.5 w-3.5" />} />
        <StatCard label="Organizations" value={organizations.length} hint={`${organizations.filter((o) => o.status === 'active').length} active`} icon={<Building2 className="h-3.5 w-3.5" />} />
        <StatCard label="Total agents" value={totalAgents} hint="Across workspaces" icon={<Bot className="h-3.5 w-3.5" />} />
        <StatCard label="Active agents" value={users.reduce((s, u) => s + Math.round(u.agents * 0.7), 0)} hint="Serving calls" icon={<Bot className="h-3.5 w-3.5" />} />
        <StatCard label="Calls (platform)" value={formatNumber(totalCalls)} hint="Lifetime interactions" icon={<PhoneCall className="h-3.5 w-3.5" />} />
        <StatCard label="Voice minutes" value={formatNumber(totalMinutes)} hint="Consumed this quarter" icon={<Gauge className="h-3.5 w-3.5" />} />
        <StatCard label="Subscription revenue" value={`₹${formatNumber(revenue)}`} hint="Monthly run rate" icon={<CreditCard className="h-3.5 w-3.5" />} />
        <StatCard label="Failed calls (24h)" value={calls.length ? failedCalls : '—'} hint={calls.length ? 'From live analytics' : 'Analytics offline'} icon={<PhoneCall className="h-3.5 w-3.5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Platform usage</CardTitle>
              <CardDescription>Voice minutes consumed per month across all tenants.</CardDescription>
            </div>
            <Badge variant="outline">Last 6 months</Badge>
          </CardHeader>
          <CardContent>
            <UsageChart data={adminUsageSeries} height={220} valueFormatter={(v) => `${formatNumber(v)} min`} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Plan distribution</CardTitle>
              <CardDescription>Accounts by subscription tier.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {planCounts.map((p) => (
              <div key={p.plan}>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <PlanBadge plan={p.plan} />
                  <span className="num font-medium text-ink-800">{p.count} accounts</span>
                </div>
                <Progress value={users.length ? (p.count / users.length) * 100 : 0} size="sm" tone={p.plan === 'enterprise' ? 'success' : p.plan === 'professional' ? 'brand' : 'ink'} />
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-line pt-3 text-[11px]">
              <span className="flex items-center gap-1 text-muted"><Wallet className="h-3 w-3" /> Credits issued</span>
              <span className="num font-medium text-ink-800">{formatNumber(users.reduce((s, u) => s + u.credits, 0))}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Recent registrations</CardTitle>
              <CardDescription>Newest accounts across the platform.</CardDescription>
            </div>
            <Link to="/admin/users" className="flex items-center gap-0.5 text-xs font-medium text-brand-600 hover:text-brand-700">
              All users <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <DataTable
            rows={[...users].sort((a, b) => +new Date(b.joinedAt) - +new Date(a.joinedAt)).slice(0, 5)}
            rowKey={(u) => u.id}
            dense
            columns={[
              {
                key: 'user',
                header: 'User',
                render: (u) => (
                  <Link to={`/admin/users/${u.id}`} className="flex items-center gap-2.5 hover:text-brand-700">
                    <Avatar name={u.name} size="sm" />
                    <div>
                      <p className="text-[12px] font-medium text-ink-800">{u.name}</p>
                      <p className="text-[10px] text-muted">{u.email}</p>
                    </div>
                  </Link>
                ),
              },
              { key: 'org', header: 'Organization', render: (u) => <span className="text-[11px] text-ink-600">{u.company}</span> },
              { key: 'plan', header: 'Plan', render: (u) => <PlanBadge plan={u.plan} /> },
              { key: 'status', header: 'Status', render: (u) => <UserStatusBadge status={u.status} /> },
              { key: 'joined', header: 'Joined', render: (u) => <span className="text-[10.5px] text-muted">{formatDate(u.joinedAt)}</span> },
            ]}
          />
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Admin activity</CardTitle>
              <CardDescription>Latest audited actions.</CardDescription>
            </div>
            <ShieldCheck className="h-4 w-4 text-ink-300" />
          </CardHeader>
          <CardContent className="space-y-3">
            {logs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex gap-2.5 border-b border-line pb-2.5 last:border-0 last:pb-0">
                <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${log.severity === 'critical' ? 'bg-red-500' : log.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                <div className="min-w-0">
                  <p className="truncate font-mono text-[10.5px] text-ink-700">{log.action}</p>
                  <p className="truncate text-[10px] text-muted">{log.target}</p>
                  <p className="text-[9px] text-ink-400">{log.actor} · {relativeTime(log.at)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
