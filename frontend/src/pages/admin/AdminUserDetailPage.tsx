import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Bot,
  Building2,
  CalendarDays,
  CreditCard,
  Mail,
  Phone,
  PhoneCall,
  Plus,
  ShieldCheck,
  UserCheck,
  UserX,
  Wallet,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAgents } from '../../context/AgentsContext';
import { useKnowledge } from '../../context/KnowledgeContext';
import { useCallLogs } from '../../hooks/useCallLogs';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Tabs } from '../../components/ui/Tabs';
import { Avatar } from '../../components/ui/Avatar';
import { Progress } from '../../components/ui/Progress';
import { DataTable } from '../../components/ui/Table';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { Field, Input, RadioCard } from '../../components/ui/Form';
import { PlanBadge, UserStatusBadge } from '../../components/admin/AdminBadges';
import { AgentStatusBadge } from '../../components/ui/StatusBadge';
import { CallStatusPill } from '../../components/calls/CallLogCard';
import { plans, seedInvoices } from '../../lib/demo-data';
import { languageName } from '../../lib/constants';
import { formatDate, formatDateTime, formatDuration, formatNumber, relativeTime } from '../../lib/utils';

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 border-b border-line py-2 text-[11.5px] last:border-0">
    <span className="shrink-0 text-muted">{label}</span>
    <span className="min-w-0 text-right font-medium text-ink-800">{value}</span>
  </div>
);

export const AdminUserDetailPage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const { users, logs, adjustCredits, changeUserPlan, setUserStatus } = useAdminData();
  const { agents } = useAgents();
  const { knowledgeBases } = useKnowledge();
  const { calls } = useCallLogs({ hours: 168, includeTranscript: false, limit: 50 });

  const user = users.find((u) => u.id === userId);
  const [tab, setTab] = useState('overview');
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [creditDelta, setCreditDelta] = useState('100');
  const [planOpen, setPlanOpen] = useState(false);
  const [nextPlan, setNextPlan] = useState(user?.plan ?? 'starter');

  const userAgents = useMemo(() => agents.slice(0, Math.max(1, user?.agents ?? 1)), [agents, user?.agents]);
  const userKbs = useMemo(() => knowledgeBases.slice(0, Math.max(1, user?.knowledgeBases ?? 1)), [knowledgeBases, user?.knowledgeBases]);
  const userLogs = useMemo(() => {
    if (!user) return logs.slice(0, 8);
    const matched = logs.filter((l) => l.actor === user.email || l.target.includes(user.company));
    return matched.length ? matched : logs.slice(0, 8);
  }, [logs, user]);

  if (!user) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-5 w-5" />}
        title="User not found"
        description="This account may have been removed."
        action={<Link to="/admin/users"><Button variant="outline">Back to users</Button></Link>}
      />
    );
  }

  const plan = plans.find((p) => p.id === user.plan) ?? plans[0];
  const minuteLimit = plan.callMinutes === 'unlimited' ? Math.max(600, user.minutesUsed) : plan.callMinutes;
  const agentLimit = plan.agentLimit === 'unlimited' ? Math.max(10, user.agents) : plan.agentLimit;

  return (
    <div className="space-y-5">
      <Link to="/admin/users" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500 hover:text-ink-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to user management
      </Link>

      <PageHeader
        title={user.name}
        description={`${user.company} · ${user.email}`}
        actions={
          <>
            <Button
              variant={user.status === 'suspended' ? 'outline' : 'danger'}
              leftIcon={user.status === 'suspended' ? <UserCheck className="h-3.5 w-3.5" /> : <UserX className="h-3.5 w-3.5" />}
              onClick={() => setUserStatus(user.id, user.status === 'suspended' ? 'active' : 'suspended')}
            >
              {user.status === 'suspended' ? 'Activate account' : 'Suspend account'}
            </Button>
            <Button variant="outline" onClick={() => { setNextPlan(user.plan); setPlanOpen(true); }} leftIcon={<CreditCard className="h-3.5 w-3.5" />}>
              Change plan
            </Button>
            <Button onClick={() => setCreditsOpen(true)} leftIcon={<Plus className="h-3.5 w-3.5" />}>
              Adjust credits
            </Button>
          </>
        }
      />

      {/* Identity strip */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-semibold text-ink-900">{user.name}</p>
                <UserStatusBadge status={user.status} />
                <PlanBadge plan={user.plan} />
                <Badge variant="outline" className="capitalize">{user.role}</Badge>
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted">
                <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {user.email}</span>
                <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {user.phone}</span>
                <span className="flex items-center gap-1"><Building2 className="h-3 w-3" /> {user.company}</span>
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 border-t border-line pt-3 text-center md:border-0 md:pt-0 md:text-right">
            {[
              ['Agents', user.agents],
              ['Calls', formatNumber(user.calls)],
              ['Credits', user.credits],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <p className="num text-base font-semibold text-ink-900">{v}</p>
                <p className="text-[9.5px] uppercase tracking-wide text-ink-400">{k}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: 'overview', label: 'Overview' },
          { id: 'agents', label: 'Agents', count: user.agents },
          { id: 'knowledge', label: 'Knowledge bases', count: user.knowledgeBases },
          { id: 'calls', label: 'Calls' },
          { id: 'usage', label: 'Usage' },
          { id: 'billing', label: 'Billing' },
          { id: 'activity', label: 'Activity' },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Personal information</CardTitle></CardHeader>
            <CardContent>
              <InfoRow label="Full name" value={user.name} />
              <InfoRow label="Email" value={user.email} />
              <InfoRow label="Phone" value={user.phone} />
              <InfoRow label="Role" value={<span className="capitalize">{user.role}</span>} />
              <InfoRow label="Joined" value={formatDate(user.joinedAt)} />
              <InfoRow label="Last active" value={relativeTime(user.lastActiveAt)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Organization</CardTitle></CardHeader>
            <CardContent>
              <InfoRow label="Company" value={user.company} />
              <InfoRow label="Plan" value={<PlanBadge plan={user.plan} />} />
              <InfoRow label="Account status" value={<UserStatusBadge status={user.status} />} />
              <InfoRow label="Agents" value={user.agents} />
              <InfoRow label="Knowledge bases" value={user.knowledgeBases} />
              <InfoRow label="Credits" value={<span className="num">{formatNumber(user.credits)}</span>} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Usage snapshot</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted">Voice minutes</span><span className="num text-ink-700">{formatNumber(user.minutesUsed)} / {minuteLimit === Infinity ? '∞' : formatNumber(minuteLimit)}</span></div>
                <Progress value={(user.minutesUsed / minuteLimit) * 100} tone="brand" size="sm" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted">Agents</span><span className="num text-ink-700">{user.agents} / {agentLimit}</span></div>
                <Progress value={(user.agents / agentLimit) * 100} tone="ink" size="sm" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted">Credits remaining</span><span className="num text-ink-700">{formatNumber(user.credits)}</span></div>
                <Progress value={Math.min(100, (user.credits / 1000) * 100)} tone={user.credits < 100 ? 'warning' : 'success'} size="sm" />
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-line pt-3 text-center">
                <div><p className="num text-sm font-semibold text-ink-900">{formatNumber(user.calls)}</p><p className="text-[9.5px] text-muted">Lifetime calls</p></div>
                <div><p className="num text-sm font-semibold text-ink-900">{formatDuration(user.calls ? Math.round((user.minutesUsed * 60) / user.calls) : 0)}</p><p className="text-[9.5px] text-muted">Avg duration</p></div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'agents' && (
        <Card>
          {user.agents === 0 ? (
            <CardContent><EmptyState compact icon={<Bot className="h-4 w-4" />} title="No agents" description="This customer has not created any voice agents." /></CardContent>
          ) : (
            <DataTable
              rows={userAgents}
              rowKey={(a) => a.id}
              columns={[
                { key: 'name', header: 'Agent', render: (a) => <span className="text-[12px] font-medium text-ink-800">{a.name}</span> },
                { key: 'lang', header: 'Language', render: (a) => <span className="text-[11px] text-muted">{languageName(a.language)}</span> },
                { key: 'status', header: 'Status', render: (a) => <AgentStatusBadge status={a.status} /> },
                { key: 'calls', header: 'Calls', render: (a) => <span className="num text-[11.5px]">{formatNumber(a.totalCalls)}</span> },
                { key: 'success', header: 'Success', render: (a) => <span className="num text-[11.5px]">{a.successRate}%</span> },
                { key: 'updated', header: 'Updated', render: (a) => <span className="text-[10.5px] text-muted">{relativeTime(a.updatedAt)}</span> },
              ]}
            />
          )}
        </Card>
      )}

      {tab === 'knowledge' && (
        <Card>
          {user.knowledgeBases === 0 ? (
            <CardContent><EmptyState compact icon={<BookOpen className="h-4 w-4" />} title="No knowledge bases" description="No documents have been uploaded by this customer." /></CardContent>
          ) : (
            <DataTable
              rows={userKbs}
              rowKey={(k) => k.id}
              columns={[
                { key: 'name', header: 'Knowledge base', render: (k) => <div><p className="text-[12px] font-medium text-ink-800">{k.name}</p><p className="max-w-xs truncate text-[10px] text-muted">{k.description}</p></div> },
                { key: 'docs', header: 'Documents', render: (k) => <span className="num text-[11.5px]">{k.documents.length}</span> },
                { key: 'chunks', header: 'Chunks', render: (k) => <span className="num text-[11.5px]">{formatNumber(k.documents.reduce((s, d) => s + d.chunks, 0))}</span> },
                { key: 'agents', header: 'Linked agents', render: (k) => <span className="num text-[11.5px]">{k.agentIds.length}</span> },
                { key: 'updated', header: 'Updated', render: (k) => <span className="text-[10.5px] text-muted">{formatDate(k.updatedAt)}</span> },
              ]}
            />
          )}
        </Card>
      )}

      {tab === 'calls' && (
        <Card>
          {calls.length === 0 ? (
            <CardContent>
              <EmptyState compact icon={<PhoneCall className="h-4 w-4" />} title="No calls available" description="Live call data comes from the Sarvam analytics API for this workspace." />
            </CardContent>
          ) : (
            <DataTable
              rows={calls.slice(0, 10)}
              rowKey={(c) => c.interaction_id}
              columns={[
                { key: 'to', header: 'Customer', render: (c) => <span className="font-mono text-[11px] text-ink-800">{c.to_number}</span> },
                { key: 'agent', header: 'Agent', render: (c) => <span className="text-[11px] text-ink-600">{c.agent_name}</span> },
                { key: 'status', header: 'Status', render: (c) => <CallStatusPill status={c.status} /> },
                { key: 'duration', header: 'Duration', render: (c) => <span className="num text-[11px]">{formatDuration(c.duration_seconds)}</span> },
                { key: 'time', header: 'Started', render: (c) => <span className="text-[10.5px] text-muted">{formatDateTime(c.start_time)}</span> },
              ]}
            />
          )}
        </Card>
      )}

      {tab === 'usage' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Consumption</CardTitle><CardDescription>Against the {plan.name} limits.</CardDescription></CardHeader>
            <CardContent className="space-y-5">
              {[
                { label: 'Voice minutes', used: user.minutesUsed, limit: minuteLimit, tone: 'brand' as const },
                { label: 'Agents', used: user.agents, limit: agentLimit, tone: 'ink' as const },
                { label: 'Knowledge bases', used: user.knowledgeBases, limit: plan.kbLimit === 'unlimited' ? Math.max(5, user.knowledgeBases) : plan.kbLimit, tone: 'success' as const },
              ].map((m) => (
                <div key={m.label}>
                  <div className="mb-1 flex justify-between text-[11.5px]"><span className="text-muted">{m.label}</span><span className="num text-ink-700">{m.used} / {m.limit}</span></div>
                  <Progress value={(m.used / Math.max(1, m.limit)) * 100} tone={m.tone} />
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Account totals</CardTitle></CardHeader>
            <CardContent>
              <InfoRow label="Calls" value={formatNumber(user.calls)} />
              <InfoRow label="Minutes used" value={formatNumber(user.minutesUsed)} />
              <InfoRow label="Credits remaining" value={formatNumber(user.credits)} />
              <InfoRow label="Est. revenue contribution" value={`₹${formatNumber(plan.price > 0 ? plan.price : 0)} / mo`} />
              <InfoRow label="Plan" value={<PlanBadge plan={user.plan} />} />
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'billing' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Subscription</CardTitle></CardHeader>
            <CardContent>
              <InfoRow label="Plan" value={<PlanBadge plan={user.plan} />} />
              <InfoRow label="Price" value={plan.price > 0 ? `₹${formatNumber(plan.price)} / mo` : 'Custom'} />
              <InfoRow label="Status" value={<UserStatusBadge status={user.status} />} />
              <InfoRow label="Credits" value={formatNumber(user.credits)} />
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Invoice history</CardTitle></CardHeader>
            <DataTable
              rows={seedInvoices}
              rowKey={(i) => i.id}
              dense
              columns={[
                { key: 'id', header: 'Invoice', render: (i) => <span className="font-mono text-[11px] text-ink-700">{i.id}</span> },
                { key: 'date', header: 'Date', render: (i) => <span className="text-[11px] text-muted">{formatDate(i.date)}</span> },
                { key: 'plan', header: 'Plan', render: (i) => <span className="text-[11px]">{i.plan}</span> },
                { key: 'amount', header: 'Amount', render: (i) => <span className="num text-[11px] font-medium">₹{formatNumber(i.amount)}</span> },
                { key: 'status', header: 'Status', render: (i) => <Badge variant={i.status === 'paid' ? 'success' : 'warning'} dot>{i.status}</Badge> },
              ]}
            />
          </Card>
        </div>
      )}

      {tab === 'activity' && (
        <Card>
          <CardHeader><CardTitle>Activity log</CardTitle><CardDescription>Recorded administrative and customer actions.</CardDescription></CardHeader>
          <CardContent>
            <ol className="space-y-4">
              {userLogs.map((log) => (
                <li key={log.id} className="flex gap-3">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${log.severity === 'critical' ? 'bg-red-500' : log.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  <div className="min-w-0 flex-1 border-b border-line pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <p className="font-mono text-[11px] font-medium text-ink-800">{log.action}</p>
                      <span className="text-[9.5px] text-ink-400">{formatDateTime(log.at)}</span>
                    </div>
                    <p className="text-[11px] text-ink-600">{log.target}</p>
                    <p className="text-[9.5px] text-ink-400">{log.actor} · {log.ip}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Credits modal */}
      <Modal
        open={creditsOpen}
        onClose={() => setCreditsOpen(false)}
        title="Adjust credits"
        description={`Current balance: ${formatNumber(user.credits)} credits`}
        footer={
          <>
            <Button variant="outline" onClick={() => setCreditsOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                adjustCredits(user.id, parseInt(creditDelta, 10) || 0);
                setCreditsOpen(false);
              }}
            >
              Apply adjustment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Credit adjustment" hint="Positive values add credits, negative values deduct.">
            <Input type="number" value={creditDelta} onChange={(e) => setCreditDelta(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {[100, 500, 1000, -100].map((v) => (
              <Button key={v} variant="outline" size="sm" onClick={() => setCreditDelta(String(v))}>
                {v > 0 ? `+${v}` : v}
              </Button>
            ))}
          </div>
          <div className="rounded-lg border border-line bg-canvas/60 p-3 text-[11px] text-muted">
            New balance: <strong className="text-ink-800">{formatNumber(Math.max(0, user.credits + (parseInt(creditDelta, 10) || 0)))}</strong> credits. This action is written to
            the audit log.
          </div>
        </div>
      </Modal>

      {/* Plan modal */}
      <Modal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Change subscription plan"
        description={`Updating the plan for ${user.company}.`}
        footer={
          <>
            <Button variant="outline" onClick={() => setPlanOpen(false)}>Cancel</Button>
            <Button onClick={() => { changeUserPlan(user.id, nextPlan); setPlanOpen(false); }}>Update plan</Button>
          </>
        }
      >
        <div className="space-y-2">
          {plans.map((p) => (
            <RadioCard
              key={p.id}
              selected={nextPlan === p.id}
              onClick={() => setNextPlan(p.id)}
              title={p.name}
              description={p.description}
              meta={<span className="text-[11px] font-medium text-ink-700">{p.price < 0 ? 'Custom' : p.price === 0 ? 'Free' : `₹${formatNumber(p.price)}/mo`}</span>}
            />
          ))}
          <p className="rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
            Plan changes are recorded in the audit log. Payment collection requires the Razorpay integration.
          </p>
        </div>
      </Modal>
    </div>
  );
};
