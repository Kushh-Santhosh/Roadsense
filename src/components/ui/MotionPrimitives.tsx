'use client';

import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/** Apple/Emil tuned spring presets */
export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 36,
  mass: 0.9,
};

export const SPRING_SHEET = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 32,
  mass: 1,
};

export const SPRING_DELIGHT = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 22,
  mass: 0.85,
};

export function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('rs-skeleton rounded-xl', className)} />;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center rounded-full bg-[var(--rs-surface-muted)] p-1 gap-0.5',
        className,
      )}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative z-0 min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors duration-150 touch-manipulation select-none',
              active ? 'text-[var(--rs-text)]' : 'text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 -z-10 rounded-full bg-[var(--rs-surface)] shadow-[var(--rs-shadow-pill)]"
              />
            )}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
