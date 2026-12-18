import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

export interface DropdownProps {
  trigger: React.ReactNode;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  align?: 'start' | 'end';
  width?: string;
  className?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({ trigger, children, align = 'end', width = 'w-52', className }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <div
          className={cn(
            'absolute z-40 mt-1.5 overflow-hidden rounded-lg border border-line bg-white p-1 shadow-pop animate-slide-up',
            align === 'end' ? 'right-0' : 'left-0',
            width,
          )}
          role="menu"
        >
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
};

export interface DropdownItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
  danger?: boolean;
}

export const DropdownItem: React.FC<DropdownItemProps> = ({ className, icon, danger, children, ...props }) => (
  <button
    type="button"
    role="menuitem"
    className={cn(
      'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors',
      danger ? 'text-danger hover:bg-red-50' : 'text-ink-700 hover:bg-ink-50',
      'disabled:pointer-events-none disabled:opacity-50',
      className,
    )}
    {...props}
  >
    {icon && <span className={cn('shrink-0', danger ? 'text-danger' : 'text-ink-400')}>{icon}</span>}
    {children}
  </button>
);

export const DropdownLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">{children}</div>
);

export const DropdownSeparator: React.FC = () => <div className="my-1 h-px bg-line" />;
