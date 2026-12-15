import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/cn';

const tones = {
  /** On the dark header: lime pill. */
  dark: {
    track: 'bg-white/10 ring-white/15',
    active: 'text-accent-ink',
    idle: 'text-white/70 hover:text-white',
    pill: 'bg-accent shadow-[0_6px_20px_-6px] shadow-accent',
  },
  /** On light surfaces: brand-coloured pill. */
  light: {
    track: 'bg-white ring-black/5',
    active: 'text-white',
    idle: 'text-ink/60 hover:text-ink',
    pill: 'bg-brand shadow-[0_6px_18px_-8px] shadow-brand',
  },
} as const;

interface SegmentedProps<T extends string> {
  /** Unique per instance; drives the shared-layout pill animation. */
  id: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  tone?: keyof typeof tones;
  className?: string;
}

/** Pill-style radio group with a spring-animated active indicator. */
export function Segmented<T extends string>({ id, value, options, onChange, label, tone = 'dark', className }: SegmentedProps<T>) {
  const s = tones[tone];
  return (
    <div role="radiogroup" aria-label={label} className={cn('relative flex rounded-full p-1 ring-1', s.track, className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative z-0 flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold tracking-wide whitespace-nowrap transition-colors duration-300 sm:px-4',
              active ? s.active : s.idle,
            )}
          >
            {active && (
              <motion.span
                layoutId={`${id}-pill`}
                className={cn('absolute inset-0 -z-10 rounded-full', s.pill)}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
