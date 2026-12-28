import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

export default function TermsPage() {
  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Back to RoadSense">
            <Logo variant="compact" size="sm" />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Terms of Use</h1>
        <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
          RoadSense provides community-reported, advisory road hazard alerts. Road conditions change
          rapidly, especially during monsoon rain; always ride attentively and obey traffic rules.
          Never type or tap while moving — submit hazard reports only when stopped, or as a
          passenger or pedestrian.
        </p>
        <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
          The city operations portal is currently a demonstration workspace and is not an official
          Greater Bengaluru Authority or municipal government system.
        </p>
      </main>
    </div>
  );
}
