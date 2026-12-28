'use client';

import React from 'react';
import { useAppLocale } from '@/components/providers/AppProviders';
import { cn } from '@/lib/utils';

export function LocaleToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useAppLocale();

  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className={cn(
        'inline-flex items-center rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-1 gap-0.5',
        className,
      )}
    >
      <button
        type="button"
        role="radio"
        aria-checked={locale === 'en'}
        onClick={() => setLocale('en')}
        className={cn(
          'h-9 px-2.5 rounded-lg text-xs font-semibold transition-colors duration-150',
          locale === 'en'
            ? 'bg-[var(--rs-surface)] text-[var(--rs-text)] shadow-xs'
            : 'text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]',
        )}
      >
        EN
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={locale === 'kn'}
        onClick={() => setLocale('kn')}
        className={cn(
          'h-9 px-2.5 rounded-lg text-xs font-semibold transition-colors duration-150',
          locale === 'kn'
            ? 'bg-[var(--rs-surface)] text-[var(--rs-text)] shadow-xs'
            : 'text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]',
        )}
      >
        ಕನ್ನಡ
      </button>
    </div>
  );
}
