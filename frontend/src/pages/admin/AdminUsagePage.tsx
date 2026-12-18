import React, { useState } from 'react';
import { Gauge, Plus, Wallet } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { Progress } from '../../components/ui/Progress';
import { StatCard } from '../../components/ui/StatCard';
import { Modal } from '../../components/ui/Modal';
import { Field, Input, Select } from '../../components/ui/Form';
import { PlanBadge } from '../../components/admin/AdminBadges';
import { formatNumber } from '../../lib/utils';

export const AdminUsagePage: React.FC = () => {
  const { users, organizations, adjustCredits } = useAdminData();
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [targetUser, setTargetUser] = useState(users[0]?.id ?? '');
  const [amount, setAmount] = useState('500');

  const maxMinutes = Math.max(...organizations.map((o) => o.minutesUsed), 1);
  const totalMinutes = organizations.reduce((s, o) => s + o.minutesUsed, 0);
  const totalCredits = users.reduce((s, u) => s + u.credits, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Usage & credits"
        description="Voice-minute consumption and credit balances across tenant organizations."
        actions={<Button leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setCreditsOpen(true)}>Allocate credits</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Voice minutes consumed" value={formatNumber(totalMinutes)} hint="This billing cycle" icon={<Gauge className="h-3.5 w-3.5" />} />
        <StatCard label="Credits outstanding" value={formatNumber(totalCredits)} hint="Across all accounts" icon={<Wallet className="h-3.5 w-3.5" />} />
        <StatCard label="Avg minutes / org" value={formatNumber(Math.round(totalMinutes / Math.max(1, organizations.length)))} hint={`${organizations.length} organizations`} icon={<Gauge className="h-3.5 w-3.5" />} />
        <StatCard label="Highest consumer" value={organizations.slice().sort((a, b) => b.minutesUsed - a.minutesUsed)[0]?.name ?? '—'} hint="By voice minutes" icon={<Gauge className="h-3.5 w-3.5" />} />
      </div>

      <Card>
        <DataTable
          rows={organizations}
          rowKey={(o) => o.id}
          columns={[
            { key: 'org', header: 'Organization', render: (o) => <span className="text-[12px] font-medium text-ink-800">{o.name}</span> },
            { key: 'plan', header: 'Plan', render: (o) => <PlanBadge plan={o.plan} /> },
            {
              key: 'minutes',
              header: 'Voice minutes',
              render: (o) => (
                <div className="min-w-[140px]">
                  <div className="mb-1 flex justify-between text-[10px]"><span className="num text-ink-600">{formatNumber(o.minutesUsed)}</span></div>
                  <Progress value={(o.minutesUsed / maxMinutes) * 100} size="sm" tone={o.plan === 'enterprise' ? 'success' : 'brand'} />
                </div>
              ),
            },
            { key: 'calls', header: 'Calls', render: (o) => <span className="num text-[11.5px]">{formatNumber(o.calls)}</span> },
            {
              key: 'credits',
              header: 'Credits',
              render: (o) => {
                const owner = users.find((u) => u.company === o.name);
                return <span className="num text-[11.5px]">{owner ? formatNumber(owner.credits) : '—'}</span>;
              },
            },
            { key: 'users', header: 'Users', render: (o) => <span className="num text-[11.5px]">{o.users}</span> },
          ]}
        />
      </Card>

      <Modal
        open={creditsOpen}
        onClose={() => setCreditsOpen(false)}
        title="Allocate credits"
        description="Credits are consumed by voice minutes and playground sessions."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreditsOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                adjustCredits(targetUser, parseInt(amount, 10) || 0);
                setCreditsOpen(false);
              }}
            >
              Allocate credits
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Account">
            <Select value={targetUser} onChange={(e) => setTargetUser(e.target.value)}>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} · {u.company} ({formatNumber(u.credits)} credits)</option>
              ))}
            </Select>
          </Field>
          <Field label="Credits to add" hint="Use a negative number to deduct.">
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <p className="rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] text-muted">
            This action is recorded in the audit log with the administrator identity.
          </p>
        </div>
      </Modal>
    </div>
  );
};
