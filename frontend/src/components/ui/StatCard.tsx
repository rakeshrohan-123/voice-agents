import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Card } from './Card';

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  delta?: { value: string; direction: 'up' | 'down'; positive?: boolean };
  icon?: React.ReactNode;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, hint, delta, icon, className }) => (
  <Card className={cn('p-4', className)}>
    <div className="flex items-start justify-between gap-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      {icon && (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink-500">
          {icon}
        </span>
      )}
    </div>
    <p className="num mt-2 text-[22px] font-semibold leading-8 text-ink-900">{value}</p>
    {(hint || delta) && (
      <div className="mt-1 flex items-center gap-2 text-[11px]">
        {delta && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-medium',
              delta.positive === false ? 'text-danger' : 'text-emerald-600',
            )}
          >
            {delta.direction === 'up' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {delta.value}
          </span>
        )}
        {hint && <span className="truncate text-muted">{hint}</span>}
      </div>
    )}
  </Card>
);
