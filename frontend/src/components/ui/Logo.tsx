import React from 'react';
import { cn } from '../../lib/utils';

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

const markSizes = { sm: 'h-6 w-6 rounded-md', md: 'h-7 w-7 rounded-[7px]', lg: 'h-9 w-9 rounded-lg' };
const textSizes = { sm: 'text-sm', md: 'text-[15px]', lg: 'text-xl' };

export const Logo: React.FC<LogoProps> = ({ size = 'md', showWordmark = true, className, wordmarkClassName }) => (
  <span className={cn('inline-flex items-center gap-2', className)}>
    <span className={cn('inline-flex shrink-0 items-center justify-center bg-brand-600', markSizes[size])}>
      <svg viewBox="0 0 24 24" fill="none" className="h-[62%] w-[62%]" aria-hidden>
        <g stroke="white" strokeWidth="2" strokeLinecap="round">
          <path d="M4 13v-2" />
          <path d="M8 16V8" />
          <path d="M12 18V6" />
          <path d="M16 15V9" />
          <path d="M20 12v0.01" />
        </g>
      </svg>
    </span>
    {showWordmark && (
      <span className={cn('font-semibold tracking-tight text-ink-900', textSizes[size], wordmarkClassName)}>
        Vayu Voice<span className="text-brand-600">.ai</span>
      </span>
    )}
  </span>
);
