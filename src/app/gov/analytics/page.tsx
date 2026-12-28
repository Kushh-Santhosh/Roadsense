'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface WardScorecard {
  ward_id: string;
  ward_name: string;
  corporation_name: string;
  open_hazards: number;
  critical_open: number;
  resolved_hazards: number;
  overdue_work_orders: number;
}

export default function GovAnalyticsPage() {
  const { data: scorecards = [] } = useQuery<WardScorecard[]>({
    queryKey: ['gov-analytics-scorecards'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase.from('ward_scorecards').select('*').order('open_hazards', { ascending: false });
      return (data as WardScorecard[]) ?? [];
    },
  });

  const exportCsv = () => {
    const header = 'Ward,Corporation,Open,Critical,Resolved,Overdue\n';
    const body = scorecards
      .map(
        (s) =>
          `"${s.ward_name}","${s.corporation_name}",${s.open_hazards},${s.critical_open},${s.resolved_hazards},${s.overdue_work_orders}`,
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roadsense-demo-ward-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalOpen = scorecards.reduce((sum, s) => sum + s.open_hazards, 0);
  const totalCritical = scorecards.reduce((sum, s) => sum + s.critical_open, 0);
  const totalResolved = scorecards.reduce((sum, s) => sum + s.resolved_hazards, 0);
  const totalOverdue = scorecards.reduce((sum, s) => sum + s.overdue_work_orders, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Ward Analytics (Demo Data)
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--rs-text-muted)]">
            Aggregated from the nightly ward_scorecards materialized view. All figures are demo
            seed data.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="rs-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--rs-navy)] px-4 text-sm font-semibold text-white dark:bg-[#F8FAFC] dark:text-[#111D2B]"
        >
          <Download className="h-4 w-4 text-[var(--rs-orange)]" /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rs-border)] rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)]">
        {[
          { label: 'Open hazards', value: totalOpen, accent: false },
          { label: 'Critical open', value: totalCritical, accent: true },
          { label: 'Resolved', value: totalResolved, accent: false },
          { label: 'Overdue work orders', value: totalOverdue, accent: true },
        ].map((stat) => (
          <div key={stat.label} className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--rs-text-muted)]">{stat.label}</p>
            <p
              className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${
                stat.accent && stat.value > 0 ? 'text-red-600 dark:text-red-400' : 'text-[var(--rs-text)]'
              }`}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Open vs critical hazards by demo ward</h2>
          <div className="flex items-center gap-3 text-[11px] text-[var(--rs-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#142536] dark:bg-[#94a3b8]" />
              Open
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
              Critical
            </span>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scorecards}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--rs-border)" vertical={false} />
              <XAxis
                dataKey="ward_name"
                tick={{ fontSize: 11, fill: 'var(--rs-text-muted)' }}
                axisLine={{ stroke: 'var(--rs-border)' }}
                tickLine={false}
                interval={0}
                angle={-22}
                textAnchor="end"
                height={62}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: 'var(--rs-text-muted)' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--rs-surface-muted)', opacity: 0.55 }}
                contentStyle={{
                  backgroundColor: 'var(--rs-surface)',
                  borderColor: 'var(--rs-border)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: 'var(--rs-text)',
                }}
                labelStyle={{ fontWeight: 600, marginBottom: 4 }}
              />
              <Bar dataKey="open_hazards" name="Open" fill="#142536" radius={[4, 4, 0, 0]} />
              <Bar dataKey="critical_open" name="Critical" fill="#DC2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
