import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  Gauge,
  PhoneCall,
  Receipt,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAgents } from '../context/AgentsContext';
import { useKnowledge } from '../context/KnowledgeContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Progress } from '../components/ui/Progress';
import { Modal } from '../components/ui/Modal';
import { DataTable } from '../components/ui/Table';
import { plans, seedInvoices } from '../lib/demo-data';
import type { Invoice, Plan } from '../lib/types';
import { cn, formatCurrency, formatDate } from '../lib/utils';

const invoiceBadge = (status: Invoice['status']) =>
  status === 'paid' ? <Badge variant="success" dot>Paid</Badge> : status === 'pending' ? <Badge variant="warning" dot>Pending</Badge> : status === 'refunded' ? <Badge variant="info" dot>Refunded</Badge> : <Badge variant="danger" dot>Failed</Badge>;

export const BillingPage: React.FC = () => {
  const { user } = useAuth();
  const { agents } = useAgents();
  const { knowledgeBases } = useKnowledge();
  const [checkout, setCheckout] = useState<Plan | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const currentPlan = plans.find((p) => p.id === user?.plan) ?? plans[0];
  const minutesLimit = user?.minutesLimit === -1 ? -1 : user?.minutesLimit ?? 0;
  const minutesPct = minutesLimit > 0 ? Math.min(100, Math.round(((user?.minutesUsed ?? 0) / minutesLimit) * 100)) : 0;

  const downloadInvoice = (inv: Invoice) => {
    const text = [
      'Vayu Voice.ai – Invoice',
      '────────────────────────────',
      `Invoice:   ${inv.id}`,
      `Date:      ${formatDate(inv.date)}`,
      `Plan:      ${inv.plan}`,
      `Amount:    ${formatCurrency(inv.amount)}`,
      `Status:    ${inv.status.toUpperCase()}`,
      `Method:    ${inv.method}`,
      '',
      'This is a system-generated copy of your invoice record.',
    ].join('\n');
    const link = document.createElement('a');
    link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
    link.download = `${inv.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing & usage"
        description="Your subscription, voice-minute usage, credits and invoice history."
        actions={
          <>
            <Link to="/pricing"><Button variant="outline">View pricing</Button></Link>
            <a href="mailto:sales@vayuvoice.ai"><Button>Contact sales</Button></a>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle>Current plan</CardTitle>
              <CardDescription>Renews monthly</CardDescription>
            </div>
            <Badge variant="brand" dot>{currentPlan.name}</Badge>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-ink-900">
              {currentPlan.price < 0 ? 'Custom' : currentPlan.price === 0 ? 'Free' : formatCurrency(currentPlan.price)}
              <span className="ml-1 text-[11px] font-normal text-muted">
                {currentPlan.price > 0 ? `/ ${currentPlan.period}` : ''}
              </span>
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{currentPlan.description}</p>
            <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[11px]">
              {[
                ['Call minutes', currentPlan.callMinutes === 'unlimited' ? 'Unlimited' : `${currentPlan.callMinutes} / mo`],
                ['Agents', currentPlan.agentLimit === 'unlimited' ? 'Unlimited' : String(currentPlan.agentLimit)],
                ['Knowledge bases', currentPlan.kbLimit === 'unlimited' ? 'Unlimited' : String(currentPlan.kbLimit)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-muted">{k}</span>
                  <span className="font-medium text-ink-700">{v}</span>
                </div>
              ))}
            </div>
            <Button variant="outline" className="mt-4 w-full" onClick={() => setCheckout(plans.find((p) => p.id === 'professional') ?? null)}>
              Change plan
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle>Usage this cycle</CardTitle>
              <CardDescription>Voice minutes and workspace resources</CardDescription>
            </div>
            <Gauge className="h-4 w-4 text-ink-300" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px]">
                <span className="text-muted">Voice minutes</span>
                <span className="num font-medium text-ink-800">
                  {user?.minutesUsed ?? 0} / {minutesLimit === -1 ? '∞' : minutesLimit}
                </span>
              </div>
              <Progress value={minutesPct} tone={minutesPct > 85 ? 'warning' : 'brand'} />
              <p className="mt-1 text-[10px] text-ink-400">{Math.max(0, minutesLimit - (user?.minutesUsed ?? 0))} minutes remaining</p>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
              {[
                { icon: Bot, label: 'Agents', value: agents.length },
                { icon: BookOpen, label: 'KB', value: knowledgeBases.length },
                { icon: Wallet, label: 'Credits', value: user?.credits ?? 0 },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label}>
                    <Icon className="mx-auto h-3.5 w-3.5 text-ink-300" />
                    <p className="num mt-1 text-[13px] font-semibold text-ink-800">{s.value}</p>
                    <p className="text-[9.5px] text-muted">{s.label}</p>
                  </div>
                );
              })}
            </div>
            <div className="rounded-md border border-line bg-canvas/60 p-2.5 text-[10.5px] leading-relaxed text-muted">
              <PhoneCall className="mr-1 inline h-3 w-3" />
              Minutes are consumed by connected calls across playground, telephony and campaigns.
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle>Payment method</CardTitle>
              <CardDescription>Used for subscription renewals</CardDescription>
            </div>
            <CreditCard className="h-4 w-4 text-ink-300" />
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-dashed border-line bg-canvas/50 px-4 py-6 text-center">
              <CreditCard className="mx-auto h-5 w-5 text-ink-300" />
              <p className="mt-2 text-[12px] font-medium text-ink-700">No payment method on file</p>
              <p className="mt-0.5 text-[10.5px] text-muted">Razorpay checkout will collect UPI, cards or netbanking.</p>
            </div>
            <Button variant="outline" className="mt-3 w-full" leftIcon={<CreditCard className="h-3.5 w-3.5" />} onClick={() => setPaymentOpen(true)}>
              Add payment method
            </Button>
            <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-ink-400">
              <ShieldCheck className="h-3 w-3" /> PCI handling by Razorpay
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Plans */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Plans</CardTitle>
            <CardDescription>Choose the limits that match your call volume.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const isCurrent = plan.id === user?.plan;
            return (
              <div key={plan.id} className={cn('flex flex-col rounded-lg border p-4', isCurrent ? 'border-brand-300 bg-brand-50/30 ring-1 ring-brand-200' : plan.highlight ? 'border-brand-200' : 'border-line')}>
                <div className="flex items-center justify-between">
                  <p className="text-[12.5px] font-semibold text-ink-900">{plan.name}</p>
                  {isCurrent ? <Badge variant="brand">Current</Badge> : plan.highlight ? <Badge variant="neutral">Popular</Badge> : null}
                </div>
                <p className="mt-2 text-lg font-semibold text-ink-900">
                  {plan.price < 0 ? 'Custom' : plan.price === 0 ? 'Free' : formatCurrency(plan.price)}
                  <span className="ml-1 text-[10px] font-normal text-muted">{plan.price > 0 ? `/ ${plan.period}` : ''}</span>
                </p>
                <ul className="mt-2 flex-1 space-y-1 border-t border-line pt-2 text-[10.5px] text-ink-600">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-1">
                      <Check className="mt-0.5 h-2.5 w-2.5 shrink-0 text-brand-600" /> {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-3 w-full"
                  size="sm"
                  variant={isCurrent ? 'outline' : plan.highlight ? 'primary' : 'outline'}
                  disabled={isCurrent}
                  onClick={() => setCheckout(plan)}
                >
                  {isCurrent ? 'Current plan' : plan.id === 'enterprise' ? 'Talk to sales' : 'Choose plan'}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Invoices */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Invoices</CardTitle>
            <CardDescription>Payment history for this workspace.</CardDescription>
          </div>
          <Receipt className="h-4 w-4 text-ink-300" />
        </CardHeader>
        <DataTable<Invoice>
          rows={seedInvoices}
          rowKey={(i) => i.id}
          columns={[
            { key: 'id', header: 'Invoice', render: (i) => <span className="font-mono text-[11.5px] text-ink-800">{i.id}</span> },
            { key: 'date', header: 'Date', render: (i) => <span className="text-[11.5px] text-muted">{formatDate(i.date)}</span> },
            { key: 'plan', header: 'Plan', render: (i) => <span className="text-[11.5px]">{i.plan}</span> },
            { key: 'amount', header: 'Amount', render: (i) => <span className="num text-[11.5px] font-medium text-ink-800">{formatCurrency(i.amount)}</span> },
            { key: 'method', header: 'Method', render: (i) => <span className="text-[11px] text-muted">{i.method}</span> },
            { key: 'status', header: 'Status', render: (i) => invoiceBadge(i.status) },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (i) => (
                <Button variant="ghost" size="sm" onClick={() => downloadInvoice(i)} leftIcon={<Download className="h-3 w-3" />}>
                  Download
                </Button>
              ),
            },
          ]}
        />
      </Card>

      {/* Checkout modal */}
      <Modal
        open={!!checkout}
        onClose={() => setCheckout(null)}
        title={checkout ? `Switch to ${checkout.name}` : undefined}
        description="Subscription checkout for Indian customers."
        footer={
          <>
            <Button variant="outline" onClick={() => setCheckout(null)}>Cancel</Button>
            {checkout?.id === 'enterprise' ? (
              <a href="mailto:sales@vayuvoice.ai"><Button>Email sales</Button></a>
            ) : (
              <Button disabled>Payment unavailable</Button>
            )}
          </>
        }
      >
        {checkout && (
          <div className="space-y-4">
            <div className="rounded-lg border border-line p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-ink-900">{checkout.name}</p>
                  <p className="text-[11px] text-muted">{checkout.description}</p>
                </div>
                <p className="text-base font-semibold text-ink-900">
                  {checkout.price < 0 ? 'Custom' : checkout.price === 0 ? 'Free' : formatCurrency(checkout.price)}
                </p>
              </div>
              <ul className="mt-3 grid gap-1 border-t border-line pt-3 text-[11px] text-ink-600 sm:grid-cols-2">
                {checkout.features.map((f) => (
                  <li key={f} className="flex items-start gap-1.5"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" /> {f}</li>
                ))}
              </ul>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50 p-3 text-[11.5px] leading-relaxed text-amber-800">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Razorpay is not configured on this deployment yet, so no payment can be taken. Once the gateway keys are set,
              UPI, cards and netbanking checkout will appear here.
            </div>

            <p className="text-[10.5px] text-ink-400">
              Need this plan now? Write to <a className="text-brand-600" href="mailto:sales@vayuvoice.ai">sales@vayuvoice.ai</a> and
              our team can activate it manually.
            </p>
          </div>
        )}
      </Modal>

      {/* Payment method modal */}
      <Modal open={paymentOpen} onClose={() => setPaymentOpen(false)} title="Add payment method" description="Payments are handled by Razorpay.">
        <div className="space-y-3 text-[12px] leading-relaxed text-ink-600">
          <div className="flex items-start gap-2 rounded-lg border border-line bg-canvas/60 p-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            Card details are never stored by Vayu Voice.ai. Razorpay's hosted checkout collects and tokenizes the payment
            method.
          </div>
          <p>
            The payment integration is pending gateway credentials on the backend. Once configured, this dialog opens the
            Razorpay checkout for UPI, cards and netbanking.
          </p>
          <a href="mailto:support@vayuvoice.ai" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-600">
            Contact support to arrange billing <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </Modal>
    </div>
  );
};
