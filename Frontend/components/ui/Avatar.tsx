import React from 'react';
import { cn } from '../../lib/cn';

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<Size, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-24 w-24 text-2xl',
};

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  src?: string | null;
  name?: string | null;
  size?: Size;
  /** Small presence dot anchored bottom-right. */
  presence?: 'online' | 'away' | 'offline';
  /** Tint applied to the generated-initial fallback. */
  tone?: 'brand' | 'ink';
  className?: string;
}

const PRESENCE_COLOR = {
  online: 'bg-emerald-500',
  away: 'bg-amber-500',
  offline: 'bg-ink-300',
} as const;

const TONE_BG = {
  brand: 'bg-brand-100 text-brand-800',
  ink: 'bg-ink-200 text-ink-700',
} as const;

/** Derives up to two initials from a display name. */
export function initialsOf(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Deterministic ui-avatars URL, so the same person always gets the same face. */
export function avatarUrl(name?: string | null): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(
    name || 'User',
  )}&background=3A6E58&color=fff&bold=true`;
}

const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  presence,
  tone = 'ink',
  className,
  ...rest
}) => {
  const [failed, setFailed] = React.useState(false);
  const initials = initialsOf(name);
  const ringClass = size === 'xl' ? 'ring-4 ring-white' : 'ring-2 ring-white';

  // Reset the failed flag whenever the source changes.
  const resolved = src && !failed ? src : avatarUrl(name);

  return (
    <span className={cn('relative inline-flex shrink-0', className)} {...rest}>
      {src && !failed ? (
        <img
          src={src}
          alt={name || 'Profile photo'}
          onError={() => setFailed(true)}
          className={cn(
            SIZES[size],
            ringClass,
            'rounded-full object-cover shadow-card',
          )}
        />
      ) : (
        <span
          role="img"
          aria-label={name ? `${name} avatar` : 'Avatar'}
          className={cn(
            SIZES[size],
            ringClass,
            'inline-flex items-center justify-center rounded-full font-bold',
            TONE_BG[tone],
          )}
        >
          {initials}
        </span>
      )}

      {presence && (
        <span
          title={presence}
          className={cn(
            'absolute bottom-0 right-0 rounded-full ring-2 ring-white',
            size === 'xl' ? 'h-5 w-5' : 'h-3.5 w-3.5',
            PRESENCE_COLOR[presence],
          )}
        />
      )}
    </span>
  );
};

export default Avatar;
