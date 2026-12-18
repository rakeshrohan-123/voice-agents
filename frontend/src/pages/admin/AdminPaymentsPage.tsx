import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Download, Receipt, RotateCcw } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { StatCard } from '../../components/ui/StatCard';
import { Modal } from '../../components/ui/Modal';
import { PaymentStatusBadge } from '../../components/admin/AdminBadges';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import type { PaymentRecord } from '../../lib/types';

export const AdminPaymentsPage: React.FC = () => {
  const { payments, setPaymentStatus } = useAdminData();
  const [refundTarget, setRefundTarget] = useState<PaymentRecord | null>(null);

  const captured = payments.filter((p) => p.status === 'captured');
  const capturedTotal = captured.reduce((s, p) => s + p.amount, 0);

  const exportCsv = () => {
    const header = 'id,organization,amount,status,method,gateway,paid_at\n';
    const rows = payments.map((p) => [p.id, p.organization, p.amount, p.status, p.method, p.gateway, p.paidAt].join(',')).join('\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows);
    link.download = 'vayu_payments.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments"
        description="Payment records from Razorpay and manual enterprise transfers."
        actions={<Button variant="outline" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportCsv}>Export</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Captured" value={formatCurrency(capturedTotal)} hint={`${captured.length} payments`} icon={<CheckCircle2 className="h-3.5 w-3.5" />} />
        <StatCard label="Pending" value={payments.filter((p) => p.status === 'pending').length} hint="Awaiting confirmation" icon={<Receipt className="h-3.5 w-3.5" />} />
        <StatCard label="Failed" value={payments.filter((p) => p.status === 'failed').length} hint="Needs retry" icon={<CreditCard className="h-3.5 w-3.5" />} />
        <StatCard label="Refunded" value={payments.filter((p) => p.status === 'refunded').length} hint="Returned to customers" icon={<RotateCcw className="h-3.5 w-3.5" />} />
      </div>

      <Card>
        <DataTable<PaymentRecord>
          rows={payments}
          rowKey={(p) => p.id}
          columns={[
            { key: 'id', header: 'Payment', render: (p) => <span className="font-mono text-[11px] text-ink-800">{p.id}</span> },
            { key: 'org', header: 'Organization', render: (p) => <span className="text-[11.5px] text-ink-700">{p.organization}</span> },
            { key: 'amount', header: 'Amount', render: (p) => <span className="num text-[11.5px] font-medium">{formatCurrency(p.amount)}</span> },
            { key: 'status', header: 'Status', render: (p) => <PaymentStatusBadge status={p.status} /> },
            { key: 'method', header: 'Method', render: (p) => <span className="text-[11px] text-muted">{p.method}</span> },
            { key: 'gateway', header: 'Gateway', render: (p) => <span className="text-[10.5px] text-muted">{p.gateway}</span> },
            { key: 'paid', header: 'Created', render: (p) => <span className="whitespace-nowrap text-[10.5px] text-muted">{formatDateTime(p.paidAt)}</span> },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (p) =>
                p.status === 'captured' ? (
                  <Button variant="ghost" size="sm" onClick={() => setRefundTarget(p)} leftIcon={<RotateCcw className="h-3 w-3" />}>
                    Refund
                  </Button>
                ) : p.status === 'pending' || p.status === 'failed' ? (
                  <Button variant="ghost" size="sm" onClick={() => setPaymentStatus(p.id, 'captured')} leftIcon={<CheckCircle2 className="h-3 w-3" />}>
                    Mark captured
                  </Button>
                ) : null,
            },
          ]}
        />
      </Card>

      <Modal
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        title="Refund payment"
        footer={
          <>
            <Button variant="outline" onClick={() => setRefundTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => { if (refundTarget) setPaymentStatus(refundTarget.id, 'refunded'); setRefundTarget(null); }}>
              Issue refund
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          Refund <strong className="text-ink-900">{refundTarget ? formatCurrency(refundTarget.amount) : ''}</strong> for{' '}
          <strong className="text-ink-900">{refundTarget?.organization}</strong>? The gateway refund will be triggered once
          Razorpay is configured; the record is updated now.
        </p>
      </Modal>
    </div>
  );
};
