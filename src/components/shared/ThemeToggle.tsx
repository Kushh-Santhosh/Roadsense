'use client';

import React, { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

const emptySubscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!mounted) {
    return (
      <div
        className={cn(
          'inline-flex h-11 w-[112px] items-center rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-1',
          className,
        )}
        aria-hidden="true"
      />
    );
  }

  const options = [
    { value: 'light', label: 'Light mode', Icon: Sun },
    { value: 'dark', label: 'Dark mode', Icon: Moon },
    { value: 'system', label: 'System theme', Icon: Monitor },
  ] as const;

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn(
        'inline-flex items-center rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-1 gap-0.5',
        className,
      )}
    >
      {options.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            onClick={() => setTheme(value)}
            className={cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150',
              active
                ? 'bg-[var(--rs-surface)] text-[var(--rs-text)] shadow-xs'
                : 'text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
