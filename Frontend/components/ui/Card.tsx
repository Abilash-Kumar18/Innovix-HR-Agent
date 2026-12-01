import React from 'react';
import { cn } from '../../lib/cn';

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Removes the default white background + border for nested/inset use. */
  plain?: boolean;
  /** Adds a hover lift. Use for cards that are themselves clickable. */
  interactive?: boolean;
  /** Compact padding (16px instead of 24px). */
  dense?: boolean;
}

const Card: React.FC<CardProps> = ({
  plain = false,
  interactive = false,
  dense = false,
  className,
  children,
  ...rest
}) => (
  <div
    className={cn(
      'rounded-2xl',
      !plain && 'border border-ink-200/70 bg-white shadow-card',
      !plain && (dense ? 'p-4' : 'p-6'),
      interactive &&
        'cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-card-hover',
      className,
    )}
    {...rest}
  >
    {children}
  </div>
);

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Slot for a button/badge pinned to the right of the header. */
  action?: React.ReactNode;
  /** Icon tile rendered left of the title. */
  icon?: React.ReactNode;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  description,
  action,
  icon,
  className,
  ...rest
}) => (
  <div className={cn('flex items-start gap-4', className)} {...rest}>
    {icon && (
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
        aria-hidden="true"
      >
        {icon}
      </span>
    )}
    <div className="min-w-0 flex-1">
      <h3 className="text-[15px] font-semibold tracking-tight text-ink-900">
        {title}
      </h3>
      {description && (
        <p className="mt-0.5 text-sm leading-relaxed text-ink-500">
          {description}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

/** Horizontal rule + label used to break a card into sections. */
export const CardSectionTitle: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <h4
    className={cn(
      'flex items-center gap-2 border-b border-ink-100 pb-3 text-sm font-semibold text-ink-900',
      className,
    )}
  >
    {children}
  </h4>
);

export default Card;

/* -------------------------------------------------------------------------- */
/* PageHeader — title block used at the top of every page.                    */
/* -------------------------------------------------------------------------- */

export interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between',
      className,
    )}
  >
    <div className="min-w-0">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink-900">
        {title}
      </h1>
      {description && (
        <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-500">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
    )}
  </div>
);
