import React from 'react';
import { Badge } from '../ui/Badge';
import type { AdminUserStatus, PaymentRecord, PlanId, SubscriptionRecord } from '../../lib/types';

const planVariants: Record<PlanId, 'neutral' | 'info' | 'brand' | 'success'> = {
  trial: 'neutral',
  starter: 'info',
  professional: 'brand',
  enterprise: 'success',
};

export const PlanBadge: React.FC<{ plan: PlanId }> = ({ plan }) => (
  <Badge variant={planVariants[plan]} className="capitalize">
    {plan === 'professional' ? 'Professional' : plan === 'enterprise' ? 'Enterprise' : plan === 'starter' ? 'Starter' : 'Trial'}
  </Badge>
);

export const UserStatusBadge: React.FC<{ status: AdminUserStatus }> = ({ status }) =>
  status === 'active' ? (
    <Badge variant="success" dot>Active</Badge>
  ) : status === 'suspended' ? (
    <Badge variant="danger" dot>Suspended</Badge>
  ) : (
    <Badge variant="warning" dot>Invited</Badge>
  );

export const SubscriptionStatusBadge: React.FC<{ status: SubscriptionRecord['status'] }> = ({ status }) =>
  status === 'active' ? (
    <Badge variant="success" dot>Active</Badge>
  ) : status === 'past_due' ? (
    <Badge variant="danger" dot>Past due</Badge>
  ) : status === 'trialing' ? (
    <Badge variant="info" dot>Trialing</Badge>
  ) : (
    <Badge variant="neutral" dot>Canceled</Badge>
  );

export const PaymentStatusBadge: React.FC<{ status: PaymentRecord['status'] }> = ({ status }) =>
  status === 'captured' ? (
    <Badge variant="success" dot>Captured</Badge>
  ) : status === 'pending' ? (
    <Badge variant="warning" dot>Pending</Badge>
  ) : status === 'refunded' ? (
    <Badge variant="info" dot>Refunded</Badge>
  ) : (
    <Badge variant="danger" dot>Failed</Badge>
  );
