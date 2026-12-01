import React from 'react';
import { cn } from '../lib/cn';

/* -------------------------------------------------------------------------- */
/* Button                                                                     */
/* -------------------------------------------------------------------------- */

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'gold';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and blocks interaction. */
  loading?: boolean;
  /** Icon rendered before the label. */
  icon?: React.ReactNode;
  /** Icon rendered after the label (chevrons, external-link arrows, ...). */
  trailingIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-600 text-white shadow-brand hover:bg-brand-700 active:bg-brand-800',
  secondary:
    'bg-ink-900 text-white shadow-card hover:bg-ink-800 active:bg-ink-950',
  outline:
    'border border-ink-200 bg-white text-ink-700 shadow-card hover:bg-ink-50 hover:border-ink-300 hover:text-ink-900',
  ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
  danger: 'bg-red-600 text-white shadow-card hover:bg-red-700 active:bg-red-800',
  gold: 'bg-gold-500 text-white shadow-card hover:bg-gold-600 active:bg-gold-700',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 rounded-lg px-3.5 text-[13px]',
  md: 'h-10 gap-2 rounded-lg px-4 text-sm',
  lg: 'h-12 gap-2 rounded-xl px-6 text-[15px]',
  icon: 'h-10 w-10 rounded-lg',
  'icon-sm': 'h-9 w-9 rounded-lg',
};

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  trailingIcon,
  fullWidth = false,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}) => {
  const iconOnly = size === 'icon' || size === 'icon-sm';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-semibold',
        'transition-all duration-200 ease-out',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20',
        'disabled:pointer-events-none disabled:opacity-50',
        !iconOnly && 'active:translate-y-px',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
          aria-hidden="true"
        />
      ) : (
        icon
      )}
      {children}
      {!loading && trailingIcon}
    </button>
  );
};

export default Button;

/* -------------------------------------------------------------------------- */
/* IconButton — square, no label. Always give it an aria-label.                */
/* -------------------------------------------------------------------------- */

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: React.ReactNode;
  variant?: 'surface' | 'ghost' | 'dark';
  size?: 'sm' | 'md';
  /** Renders a small dot in the top-right corner. */
  badge?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  icon,
  variant = 'surface',
  size = 'md',
  badge = false,
  className,
  ...rest
}) => {
  const variants = {
    surface:
      'border border-ink-200 bg-white text-ink-500 shadow-card hover:border-ink-300 hover:bg-ink-50 hover:text-ink-900',
    ghost: 'text-ink-500 hover:bg-ink-100 hover:text-ink-900',
    dark: 'bg-white/10 text-white hover:bg-white/20',
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-lg',
        'transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20',
        'disabled:pointer-events-none disabled:opacity-50',
        size === 'sm' ? 'h-9 w-9' : 'h-10 w-10',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {badge && (
        <span
          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"
          aria-hidden="true"
        />
      )}
    </button>
  );
};
