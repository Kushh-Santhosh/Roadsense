'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleToggle } from '@/components/shared/LocaleToggle';

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 lg:px-6">
        <div className="flex items-center gap-2 min-w-0">
          <Link href="/admin" aria-label="RoadSense Platform Admin" className="shrink-0">
            <Logo variant="compact" size="sm" className="sm:hidden" />
            <Logo variant="compact" size="md" className="hidden sm:inline-flex" />
          </Link>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--rs-text)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--rs-orange)]" aria-hidden="true" />
            Platform admin
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <LocaleToggle />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">{children}</main>
    </div>
  );
}
