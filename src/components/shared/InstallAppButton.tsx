'use client';

import React from 'react';
import { Download, Share } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePwaInstall } from '@/components/providers/AppProviders';
import { cn } from '@/lib/utils';

export function InstallAppButton({ className }: { className?: string }) {
  const t = useTranslations('auth');
  const { canInstall, isIosSafari, promptInstall } = usePwaInstall();

  if (canInstall) {
    return (
      <button
        type="button"
        onClick={promptInstall}
        className={cn(
          'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-4 text-sm font-semibold text-[var(--rs-text)] transition-colors duration-150 hover:bg-[var(--rs-surface-muted)]',
          className,
        )}
      >
        <Download className="h-4 w-4 text-[var(--rs-orange)]" aria-hidden="true" />
        <span>{t('installApp')}</span>
      </button>
    );
  }

  if (isIosSafari) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--rs-text-muted)]',
          className,
        )}
      >
        <Share className="h-4 w-4 shrink-0 text-[var(--rs-orange)]" aria-hidden="true" />
        <span>{t('iosInstallHint')}</span>
      </div>
    );
  }

  return null;
}
