import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface Step {
  id: string;
  title: string;
  description?: string;
}

export interface StepperProps {
  steps: Step[];
  current: number;
  onStepClick?: (index: number) => void;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export const Stepper: React.FC<StepperProps> = ({ steps, current, onStepClick, orientation = 'horizontal', className }) => {
  if (orientation === 'vertical') {
    return (
      <nav className={cn('space-y-1', className)} aria-label="Steps">
        {steps.map((step, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onStepClick?.(i)}
              className={cn(
                'flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                active ? 'bg-brand-50' : 'hover:bg-ink-50',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold',
                  done && 'border-brand-600 bg-brand-600 text-white',
                  active && 'border-brand-600 bg-white text-brand-700 ring-2 ring-brand-600/20',
                  !done && !active && 'border-ink-200 bg-white text-ink-400',
                )}
              >
                {done ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cn('block text-[13px] font-medium', active ? 'text-brand-800' : 'text-ink-700')}>{step.title}</span>
                {step.description && <span className="mt-0.5 block text-[11px] leading-snug text-muted">{step.description}</span>}
              </span>
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className={cn('flex items-center gap-2 overflow-x-auto', className)} aria-label="Steps">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={step.id}>
            {i > 0 && <span className={cn('h-px min-w-4 flex-1', done ? 'bg-brand-300' : 'bg-line')} />}
            <button
              type="button"
              onClick={() => onStepClick?.(i)}
              className="flex shrink-0 items-center gap-2 py-1"
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors',
                  done && 'border-brand-600 bg-brand-600 text-white',
                  active && 'border-brand-600 bg-white text-brand-700 ring-2 ring-brand-600/20',
                  !done && !active && 'border-ink-200 bg-white text-ink-400',
                )}
              >
                {done ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span
                className={cn(
                  'whitespace-nowrap text-[12px] font-medium',
                  active ? 'text-ink-900' : done ? 'text-ink-600' : 'text-ink-400',
                )}
              >
                {step.title}
              </span>
            </button>
          </React.Fragment>
        );
      })}
    </nav>
  );
};
