import React from 'react';
import { AlertCircle, ChevronDown, Search } from 'lucide-react';
import { cn } from '../../lib/cn';

/* -------------------------------------------------------------------------- */
/* Shared control shell                                                      */
/* -------------------------------------------------------------------------- */

const CONTROL_BASE = [
  'w-full rounded-lg border bg-white text-sm text-ink-900',
  'transition-all duration-200 placeholder:text-ink-400',
  'focus:outline-none focus:ring-4 focus:ring-brand-500/15',
  'disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400',
].join(' ');

const CONTROL_OK = 'border-ink-200 hover:border-ink-300 focus:border-brand-500';
const CONTROL_ERR =
  'border-red-300 bg-red-50/40 hover:border-red-400 focus:border-red-500 focus:ring-red-500/15';

/* -------------------------------------------------------------------------- */
/* Field — label + control + hint/error, so every form in the app matches.    */
/* -------------------------------------------------------------------------- */

export interface FieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({
  label,
  hint,
  error,
  required,
  htmlFor,
  className,
  children,
}) => (
  <div className={cn('space-y-1.5', className)}>
    {label && (
      <label
        htmlFor={htmlFor}
        className="block text-[13px] font-medium text-ink-700"
      >
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
        <AlertCircle size={13} className="shrink-0" />
        {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-ink-400">{hint}</p>
    ) : null}
  </div>
);

/* -------------------------------------------------------------------------- */
/* Input                                                                     */
/* -------------------------------------------------------------------------- */

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  invalid?: boolean;
  /** Icon absolutely positioned inside the field. Pads the left side. */
  leadingIcon?: React.ReactNode;
  /** Element rendered inside the right edge (e.g. a reveal-password button). */
  trailing?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  invalid = false,
  leadingIcon,
  trailing,
  className,
  ...rest
}) => (
  <div className="relative">
    {leadingIcon && (
      <span
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"
        aria-hidden="true"
      >
        {leadingIcon}
      </span>
    )}
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        CONTROL_BASE,
        'h-11',
        leadingIcon ? 'pl-10' : 'pl-3.5',
        trailing ? 'pr-10' : 'pr-3.5',
        invalid ? CONTROL_ERR : CONTROL_OK,
        className,
      )}
      {...rest}
    />
    {trailing && (
      <span className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</span>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/* SearchInput                                                               */
/* -------------------------------------------------------------------------- */

export const SearchInput: React.FC<
  Omit<InputProps, 'leadingIcon' | 'type'>
> = ({ className, ...rest }) => (
  <div className={cn('relative', className)}>
    <span
      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"
      aria-hidden="true"
    >
      <Search size={16} />
    </span>
    <input
      type="search"
      aria-label="Search"
      className={cn(
        CONTROL_BASE,
        'h-10 pl-10 pr-3',
        '[&::-webkit-search-cancel-button]:appearance-none',
        CONTROL_OK,
      )}
      {...rest}
    />
  </div>
);

/* -------------------------------------------------------------------------- */
/* Select                                                                    */
/* -------------------------------------------------------------------------- */

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select: React.FC<SelectProps> = ({
  invalid = false,
  className,
  children,
  ...rest
}) => (
  <div className="relative">
    <select
      aria-invalid={invalid || undefined}
      className={cn(
        CONTROL_BASE,
        'h-11 cursor-pointer py-0 pl-3.5 pr-9',
        invalid ? CONTROL_ERR : CONTROL_OK,
        className,
      )}
      {...rest}
    >
      {children}
    </select>
    <ChevronDown
      size={16}
      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400"
      aria-hidden="true"
    />
  </div>
);

/* -------------------------------------------------------------------------- */
/* Textarea                                                                  */
/* -------------------------------------------------------------------------- */

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea: React.FC<TextareaProps> = ({
  invalid = false,
  className,
  rows = 4,
  ...rest
}) => (
  <textarea
    rows={rows}
    aria-invalid={invalid || undefined}
    className={cn(
      CONTROL_BASE,
      'resize-y py-2.5 pl-3.5 pr-3.5 leading-relaxed',
      invalid ? CONTROL_ERR : CONTROL_OK,
      className,
    )}
    {...rest}
  />
);

/* -------------------------------------------------------------------------- */
/* SegmentedControl — replaces the hand-rolled tab switchers.                 */
/* -------------------------------------------------------------------------- */

export interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: React.ReactNode; count?: number }>;
  className?: string;
  ariaLabel?: string;
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-1 rounded-xl border border-ink-200 bg-ink-100/70 p-1',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200',
              active
                ? 'bg-white text-ink-900 shadow-card'
                : 'text-ink-500 hover:text-ink-800',
            )}
          >
            {opt.label}
            {typeof opt.count === 'number' && (
              <span
                className={cn(
                  'tabular rounded-full px-1.5 py-px text-[11px] font-semibold',
                  active ? 'bg-brand-100 text-brand-700' : 'bg-ink-200 text-ink-600',
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
