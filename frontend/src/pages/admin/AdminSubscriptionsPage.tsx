import React, { useState } from 'react';
import { CreditCard, MoreHorizontal, RefreshCcw, XCircle } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { StatCard } from '../../components/ui/StatCard';
import { Dropdown, DropdownItem, DropdownSeparator } from '../../components/ui/Dropdown';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { RadioCard } from '../../components/ui/Form';
import { PlanBadge, SubscriptionStatusBadge } from '../../components/admin/AdminBadges';
import { plans } from '../../lib/demo-data';
import { formatCurrency, formatDate } from '../../lib/utils';
import type { PlanId, SubscriptionRecord } from '../../lib/types';

export const AdminSubscriptionsPage: React.FC = () => {
  const { subscriptions, setSubscriptionPlan, setSubscriptionStatus } = useAdminData();
  const [planTarget, setPlanTarget] = useState<SubscriptionRecord | null>(null);
  const [nextPlan, setNextPlan] = useState<PlanId>('starter');

  const mrr = subscriptions.reduce((s, x) => s + x.mrr, 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Subscription management" description="Customer plans, billing status and recurring revenue." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly recurring revenue" value={formatCurrency(mrr)} hint="Active subscriptions" icon={<CreditCard className="h-3.5 w-3.5" />} />
        <StatCard label="Active subscriptions" value={subscriptions.filter((s) => s.status === 'active').length} hint={`${subscriptions.length} total`} icon={<CreditCard className="h-3.5 w-3.5" />} />
        <StatCard label="Past due" value={subscriptions.filter((s) => s.status === 'past_due').length} hint="Requires follow-up" icon={<XCircle className="h-3.5 w-3.5" />} />
        <StatCard label="Trialing" value={subscriptions.filter((s) => s.status === 'trialing').length} hint="Conversion opportunities" icon={<RefreshCcw className="h-3.5 w-3.5" />} />
      </div>

      <Card>
        <DataTable<SubscriptionRecord>
          rows={subscriptions}
          rowKey={(s) => s.id}
          columns={[
            { key: 'org', header: 'Organization', render: (s) => <span className="text-[12px] font-medium text-ink-800">{s.organization}</span> },
            { key: 'plan', header: 'Plan', render: (s) => <PlanBadge plan={s.plan} /> },
            { key: 'status', header: 'Status', render: (s) => <SubscriptionStatusBadge status={s.status} /> },
            { key: 'seats', header: 'Seats', render: (s) => <span className="num text-[11.5px]">{s.seats}</span> },
            { key: 'mrr', header: 'MRR', render: (s) => <span className="num text-[11.5px]">{s.mrr ? formatCurrency(s.mrr) : 'Custom'}</span> },
            { key: 'renews', header: 'Renews', render: (s) => <span className="text-[10.5px] text-muted">{formatDate(s.renewsAt)}</span> },
            { key: 'started', header: 'Started', render: (s) => <span className="text-[10.5px] text-muted">{formatDate(s.startedAt)}</span> },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (s) => (
                <Dropdown
                  width="w-48"
                  trigger={<button className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Subscription actions"><MoreHorizontal className="h-4 w-4" /></button>}
                >
                  {(close) => (
                    <>
                      <DropdownItem icon={<CreditCard className="h-4 w-4" />} onClick={() => { setNextPlan(s.plan); setPlanTarget(s); close(); }}>Change plan</DropdownItem>
                      <DropdownSeparator />
                      {s.status === 'canceled' ? (
                        <DropdownItem icon={<RefreshCcw className="h-4 w-4" />} onClick={() => { setSubscriptionStatus(s.id, 'active'); close(); }}>Reactivate</DropdownItem>
                      ) : (
                        <DropdownItem danger icon={<XCircle className="h-4 w-4" />} onClick={() => { setSubscriptionStatus(s.id, 'canceled'); close(); }}>Cancel subscription</DropdownItem>
                      )}
                    </>
                  )}
                </Dropdown>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={!!planTarget}
        onClose={() => setPlanTarget(null)}
        title="Change subscription plan"
        description={planTarget?.organization}
        footer={
          <>
            <Button variant="outline" onClick={() => setPlanTarget(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (planTarget) setSubscriptionPlan(planTarget.id, nextPlan);
                setPlanTarget(null);
              }}
            >
              Update plan
            </Button>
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
              meta={<span className="text-[11px] font-medium text-ink-700">{p.price > 0 ? formatCurrency(p.price) : p.price === 0 ? 'Free' : 'Custom'}</span>}
            />
          ))}
        </div>
      </Modal>
    </div>
  );
};
