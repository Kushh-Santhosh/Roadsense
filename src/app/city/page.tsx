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

  const totalOpen = rows.reduce((s, r) => s + r.open_hazards, 0);
  const totalCritical = rows.reduce((s, r) => s + r.critical_open, 0);
  const totalResolved = rows.reduce((s, r) => s + r.resolved_hazards, 0);
  const totalOverdue = rows.reduce((s, r) => s + r.overdue_work_orders, 0);

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="sticky top-0 z-20 border-b border-[var(--rs-border)] bg-[var(--rs-surface)]/92 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/app" className="rs-pressable shrink-0">
            <Logo variant="compact" size="md" />
          </Link>
          <span className="truncate rounded-full bg-[var(--rs-surface-muted)] px-3 py-1 text-[11px] sm:text-xs font-medium text-[var(--rs-text-muted)]">
            Demo city workspace: not an official government system
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6 pb-safe">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Bengaluru Demo City Scorecard
          </h1>
          <p className="max-w-2xl text-sm text-[var(--rs-text-muted)]">
            Seeded demonstration wards across the five Greater Bengaluru Authority corporations.
            All statistics and boundaries below are approximate demo data.
          </p>
        </div>

        {/* Hairline summary metric strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--rs-border)] rounded-2xl border border-[var(--rs-border)] overflow-hidden">
          {[
            { label: 'Open hazards', value: totalOpen, accent: false },
            { label: 'Critical open', value: totalCritical, accent: true },
            { label: 'Fixed & confirmed', value: totalResolved, accent: false },
            { label: 'Overdue work orders', value: totalOverdue, accent: true },
          ].map((stat) => (
            <div key={stat.label} className="bg-[var(--rs-surface)] p-4 sm:p-5">
              <p className="text-xs font-medium text-[var(--rs-text-muted)]">{stat.label}</p>
              <p
                className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${
                  stat.accent && stat.value > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-[var(--rs-text)]'
                }`}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Calm Linear/Vercel hairline ward table */}
        <section className="overflow-x-auto rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)]">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="border-b border-[var(--rs-border)] text-[11px] font-medium text-[var(--rs-text-muted)]">
              <tr>
                <th className="px-5 py-3">Ward (Demo)</th>
                <th className="px-4 py-3 hidden sm:table-cell">Corporation</th>
                <th className="px-4 py-3 text-right">Open</th>
                <th className="px-4 py-3 text-right">Critical</th>
                <th className="px-4 py-3 text-right">Fixed</th>
                <th className="px-4 py-3 w-32 hidden md:table-cell">Share critical</th>
                <th className="px-4 py-3 w-10" aria-label="Open ward detail" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rs-border)]">
              {rows.map((w) => {
                const critPct =
                  w.open_hazards > 0 ? Math.round((w.critical_open / w.open_hazards) * 100) : 0;
                return (
                  <tr
                    key={w.ward_id}
                    className="group hover:bg-[var(--rs-surface-muted)]/45 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <Link href={`/city/${w.ward_slug}`} className="flex items-center gap-2.5">
                        <Building2 className="h-4 w-4 shrink-0 text-[var(--rs-orange-ink)]" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--rs-text)] group-hover:text-[var(--rs-orange-ink)] transition-colors">
                            {w.ward_name}
                          </p>
                          <p className="text-[11px] text-[var(--rs-text-muted)]">
                            Ward {w.ward_number} · Demo
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--rs-text-muted)] hidden sm:table-cell">
                      {w.corporation_name}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums">
                      {w.open_hazards}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-red-600 dark:text-red-400">
                      {w.critical_open}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {w.resolved_hazards}
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--rs-surface-muted)]">
                          <div
                            className="h-full rounded-full bg-red-500"
                            style={{ width: `${critPct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-mono text-[10px] tabular-nums text-[var(--rs-text-muted)]">
                          {critPct}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/city/${w.ward_slug}`}
                        aria-label={`View ${w.ward_name} ward`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--rs-text-muted)] group-hover:bg-[var(--rs-surface-muted)] group-hover:text-[var(--rs-text)]"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
