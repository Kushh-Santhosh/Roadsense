'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from '@/components/brand/Logo';

interface ScorecardRow {
  ward_id: string;
  ward_name: string;
  ward_slug: string;
  ward_number: number;
  corporation_name: string;
  open_hazards: number;
  critical_open: number;
  resolved_hazards: number;
  overdue_work_orders: number;
}

export default function CityScorecardPage() {
  const { data: rows = [] } = useQuery<ScorecardRow[]>({
    queryKey: ['city-scorecards'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('ward_scorecards')
        .select('*')
        .order('open_hazards', { ascending: false });
      return (data as ScorecardRow[]) ?? [];
    },
  });

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/app">
            <Logo variant="compact" size="md" />
          </Link>
          <span className="rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3 py-1 text-xs font-medium text-[var(--rs-text-muted)]">
            Demo city workspace: not an official government system
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight">Bengaluru Demo City Scorecard</h1>
          <p className="text-sm text-[var(--rs-text-muted)]">
            Seeded demonstration wards across the five Greater Bengaluru Authority corporations.
            All statistics and boundaries below are approximate demo data.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((w) => (
            <Link
              key={w.ward_id}
              href={`/city/${w.ward_slug}`}
              className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-3 hover:border-[var(--rs-orange)] transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[var(--rs-text-muted)] flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-[var(--rs-orange)]" />
                    Ward {w.ward_number} · Demo
                  </p>
                  <h2 className="text-base font-bold mt-0.5">{w.ward_name}</h2>
                  <p className="text-[11px] text-[var(--rs-text-muted)]">{w.corporation_name}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--rs-text-muted)] shrink-0" />
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--rs-surface-muted)] p-2.5 text-center text-xs">
                <div>
                  <p className="text-[10px] text-[var(--rs-text-muted)]">Open</p>
                  <p className="font-mono font-bold tabular-nums">{w.open_hazards}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--rs-text-muted)]">Critical</p>
                  <p className="font-mono font-bold tabular-nums text-red-600 dark:text-red-400">
                    {w.critical_open}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--rs-text-muted)]">Fixed</p>
                  <p className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {w.resolved_hazards}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
