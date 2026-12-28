import React from 'react';

export default function GovOverviewShellPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--rs-text)]">
          Ward Operations Overview
        </h1>
        <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
          Jurisdiction metrics, SLA due clocks, and open hazards will connect to Supabase in Phase 2
          and Phase 8.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Open hazards', value: '—', meta: 'Scoped to your wards' },
          { label: 'SLA due today', value: '—', meta: 'Demo policy' },
          { label: 'Overdue escalations', value: '—', meta: 'Auto-escalates to division head' },
          { label: 'Fixed this week', value: '—', meta: 'Awaiting rider confirmation' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5"
          >
            <p className="text-sm font-medium text-[var(--rs-text-muted)]">{card.label}</p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--rs-text)]">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[var(--rs-text-muted)]">{card.meta}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
