import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

export default function SafetyPage() {
  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6">
          <Link href="/app"><Logo variant="compact" size="sm" /></Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">Eyes on the road</h1>
        <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
          RoadSense is built around zero distraction. Above 10 km/h, reporting is locked behind a
          pull-over prompt (with a passenger/pedestrian override). During Ride Mode, every control
          except End ride and Mute disappears so your attention stays on traffic.
        </p>
        <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
          RoadSense alerts are advisory only — road conditions change continuously, especially in
          Bengaluru monsoon rain. Always ride defensively and follow traffic signals.
        </p>
      </main>
    </div>
  );
}
