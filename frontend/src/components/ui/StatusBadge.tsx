import React from 'react';
import { Badge, BadgeVariant } from './Badge';
import type { AgentStatus, CampaignStatus, DocumentStatus, PhoneStatus } from '../../lib/types';

const agentMap: Record<AgentStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: 'Draft', variant: 'neutral' },
  active: { label: 'Active', variant: 'success' },
  paused: { label: 'Paused', variant: 'warning' },
  failed: { label: 'Failed', variant: 'danger' },
};

const campaignMap: Record<CampaignStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: 'Draft', variant: 'neutral' },
  scheduled: { label: 'Scheduled', variant: 'info' },
  running: { label: 'Running', variant: 'brand' },
  paused: { label: 'Paused', variant: 'warning' },
  completed: { label: 'Completed', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
};

const docMap: Record<DocumentStatus, { label: string; variant: BadgeVariant }> = {
  queued: { label: 'Queued', variant: 'neutral' },
  processing: { label: 'Processing', variant: 'warning' },
  indexed: { label: 'Indexed', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
};

const phoneMap: Record<PhoneStatus, { label: string; variant: BadgeVariant }> = {
  active: { label: 'Active', variant: 'success' },
  pending: { label: 'Pending verification', variant: 'warning' },
  released: { label: 'Released', variant: 'neutral' },
};

export const AgentStatusBadge: React.FC<{ status: AgentStatus }> = ({ status }) => {
  const cfg = agentMap[status];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
};

export const CampaignStatusBadge: React.FC<{ status: CampaignStatus }> = ({ status }) => {
  const cfg = campaignMap[status];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
};

export const DocumentStatusBadge: React.FC<{ status: DocumentStatus }> = ({ status }) => {
  const cfg = docMap[status];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
};

export const PhoneStatusBadge: React.FC<{ status: PhoneStatus }> = ({ status }) => {
  const cfg = phoneMap[status];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
};
