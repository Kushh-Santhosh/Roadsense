import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

export default function HowItWorksPage() {
  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6">
          <Link href="/app"><Logo variant="compact" size="sm" /></Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">How RoadSense works</h1>
        <ol className="space-y-4 text-sm text-[var(--rs-text-muted)] list-decimal pl-5">
          <li><strong className="text-[var(--rs-text)]">Report when stopped:</strong> photo, GPS spot, and category in three taps. Duplicate reports within 25 m (40 m for waterlogging) merge automatically.</li>
          <li><strong className="text-[var(--rs-text)]">Verify &amp; keep fresh:</strong> waterlogged stretches expire after 24 hours without confirmation; structural defects after 7 days. Stale never means fixed.</li>
          <li><strong className="text-[var(--rs-text)]">Warn ahead of time:</strong> calm spoken alerts in English or Kannada, vibration, car speakers, or the clip-on helmet prototype.</li>
          <li><strong className="text-[var(--rs-text)]">Assign, fix &amp; confirm:</strong> ward engineers track repairs with SLAs; riders confirm when the road is actually level.</li>
        </ol>
      </main>
    </div>
  );
}
