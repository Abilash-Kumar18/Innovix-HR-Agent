import React from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone =
  | 'neutral'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'gold';

export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  /** Leading dot, useful for status pills. */
  dot?: boolean;
  /** Pulse the dot — signals "live / pending". */
  pulse?: boolean;
  icon?: React.ReactNode;
}

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-ink-100 text-ink-600 ring-ink-200/70',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200/70',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200/70',
  danger: 'bg-red-50 text-red-700 ring-red-200/70',
  info: 'bg-sky-50 text-sky-700 ring-sky-200/70',
  gold: 'bg-gold-50 text-gold-700 ring-gold-200/70',
};

const DOTS: Record<BadgeTone, string> = {
  neutral: 'bg-ink-400',
  brand: 'bg-brand-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  info: 'bg-sky-500',
  gold: 'bg-gold-500',
};

const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  size = 'sm',
  dot = false,
  pulse = false,
  icon,
  className,
  children,
  ...rest
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset',
      size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs',
      TONES[tone],
      className,
    )}
    {...rest}
  >
    {dot && (
      <span className="relative flex h-1.5 w-1.5 shrink-0">
        {pulse && (
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
              DOTS[tone],
            )}
          />
        )}
        <span
          className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', DOTS[tone])}
        />
      </span>
    )}
    {icon}
    {children}
  </span>
);

export default Badge;

/** Maps a free-form status string from the API onto a badge tone. */
export function statusTone(status: unknown): BadgeTone {
  switch (String(status ?? '').toLowerCase()) {
    case 'approved':
    case 'active':
    case 'paid':
    case 'hired':
      return 'success';
    case 'pending':
    case 'on leave':
      return 'warning';
    case 'rejected':
    case 'inactive':
    case 'failed':
      return 'danger';
    case 'remote':
      return 'info';
    case 'interviewing':
      return 'gold';
    default:
      return 'neutral';
  }
}
