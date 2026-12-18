import React from 'react';
import { cn } from '../../lib/utils';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  variant?: 'underline' | 'pill';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ items, value, onChange, variant = 'underline', className }) => {
  if (variant === 'pill') {
    return (
      <div className={cn('inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1', className)}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              value === item.id ? 'bg-ink-900 text-white' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-800',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={cn('ml-1.5 text-[10px]', value === item.id ? 'text-white/60' : 'text-ink-400')}>{item.count}</span>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-5 overflow-x-auto border-b border-line', className)}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={cn(
            'relative -mb-px whitespace-nowrap border-b-2 pb-2.5 pt-1 text-[13px] font-medium transition-colors',
            value === item.id
              ? 'border-brand-600 text-ink-900'
              : 'border-transparent text-muted hover:border-ink-200 hover:text-ink-700',
          )}
        >
          {item.label}
          {item.count !== undefined && (
            <span
              className={cn(
                'ml-1.5 rounded px-1.5 py-0.5 text-[10px]',
                value === item.id ? 'bg-brand-50 text-brand-700' : 'bg-ink-50 text-ink-500',
              )}
            >
              {item.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};
