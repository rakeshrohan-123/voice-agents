import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../lib/utils';

/* ── Field wrapper ──────────────────────────────────────────────────────── */

export interface FieldProps {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const Field: React.FC<FieldProps> = ({ label, htmlFor, hint, error, required, children, className }) => (
  <div className={cn('space-y-1.5', className)}>
    {label && (
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-[13px] font-medium text-ink-800">
        {label}
        {required && <span className="text-danger">*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p className="text-xs text-danger">{error}</p>
    ) : hint ? (
      <p className="text-xs text-muted">{hint}</p>
    ) : null}
  </div>
);

/* ── Input ──────────────────────────────────────────────────────────────── */

const controlClasses =
  'w-full rounded-lg border bg-white text-sm text-ink placeholder:text-ink-300 transition-colors ' +
  'focus:outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-400';

const validControl = 'border-line hover:border-ink-200 focus:border-brand-500 focus:ring-brand-600/15';
const invalidControl = 'border-danger/60 focus:border-danger focus:ring-red-500/15';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  leadingIcon?: React.ReactNode;
  trailing?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, leadingIcon, trailing, ...props }, ref) => (
    <div className="relative">
      {leadingIcon && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">{leadingIcon}</span>
      )}
      <input
        ref={ref}
        className={cn(
          controlClasses,
          invalid ? invalidControl : validControl,
          'h-10 px-3',
          leadingIcon ? 'pl-9' : null,
          trailing ? 'pr-10' : null,
          className,
        )}
        {...props}
      />
      {trailing && <span className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</span>}
    </div>
  ),
);
Input.displayName = 'Input';

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'trailing'> {}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>((props, ref) => {
  const [visible, setVisible] = React.useState(false);
  return (
    <Input
      ref={ref}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-600"
          aria-label={visible ? 'Hide password' : 'Show password'}
          tabIndex={-1}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
      {...props}
    />
  );
});
PasswordInput.displayName = 'PasswordInput';

/* ── Select ─────────────────────────────────────────────────────────────── */

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, invalid, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        controlClasses,
        invalid ? invalidControl : validControl,
        'h-10 appearance-none bg-[url("data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20fill%3D%22none%22%20stroke%3D%22%2364748B%22%20stroke-width%3D%221.5%22%3E%3Cpath%20d%3D%22m4%206%204%204%204-4%22%2F%3E%3C%2Fsvg%3E")] bg-[right_0.65rem_center] bg-no-repeat px-3 pr-9',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

/* ── Textarea ───────────────────────────────────────────────────────────── */

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        controlClasses,
        invalid ? invalidControl : validControl,
        'min-h-[96px] resize-y px-3 py-2.5 leading-relaxed',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

/* ── Checkbox ───────────────────────────────────────────────────────────── */

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(({ className, label, ...props }, ref) => (
  <label className={cn('flex cursor-pointer items-start gap-2.5 text-sm text-ink-700', className)}>
    <input
      ref={ref}
      type="checkbox"
      className="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-brand-600 accent-brand-600 focus:ring-brand-600/30"
      {...props}
    />
    {label && <span className="leading-snug">{label}</span>}
  </label>
));
Checkbox.displayName = 'Checkbox';

/* ── Toggle ─────────────────────────────────────────────────────────────── */

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, description, disabled }) => (
  <div className="flex items-start justify-between gap-4">
    {(label || description) && (
      <div className="min-w-0">
        {label && <p className="text-sm font-medium text-ink-800">{label}</p>}
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
    )}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50',
        checked ? 'bg-brand-600' : 'bg-ink-200',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[18px]' : 'translate-x-0.5',
        )}
      />
    </button>
  </div>
);

/* ── Radio card ─────────────────────────────────────────────────────────── */

export interface RadioCardProps {
  selected: boolean;
  onClick: () => void;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}

export const RadioCard: React.FC<RadioCardProps> = ({ selected, onClick, title, description, icon, meta, className }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={selected}
    className={cn(
      'flex w-full items-start gap-3 rounded-lg border p-3.5 text-left transition-colors',
      selected ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500' : 'border-line bg-white hover:border-ink-200',
      className,
    )}
  >
    {icon && (
      <span className={cn('mt-0.5 shrink-0', selected ? 'text-brand-600' : 'text-ink-400')}>{icon}</span>
    )}
    <span className="min-w-0 flex-1">
      <span className="flex items-center justify-between gap-2">
        <span className={cn('text-sm font-medium', selected ? 'text-brand-900' : 'text-ink-800')}>{title}</span>
        {meta}
      </span>
      {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
    </span>
        <span
      className={cn(
        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
        selected ? 'border-brand-600' : 'border-ink-200',
      )}
    >
      {selected && <span className="h-2 w-2 rounded-full bg-brand-600" />}
    </span>
  </button>
);
