import React from 'react';
import { cn } from '../../lib/utils';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action, className, compact }) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center rounded-lg border border-dashed border-line bg-canvas/50 px-6 text-center',
      compact ? 'py-8' : 'py-14',
      className,
    )}
  >
    {icon && <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink-400">{icon}</div>}
    <p className="text-sm font-medium text-ink-800">{title}</p>
    {description && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
