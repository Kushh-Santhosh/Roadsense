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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ward Analytics (Demo Data)</h1>
          <p className="text-xs text-[var(--rs-text-muted)]">
            Aggregated from the nightly ward_scorecards materialized view. All figures are demo
            seed data.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--rs-navy)] px-4 text-sm font-semibold text-white"
        >
          <Download className="h-4 w-4 text-[var(--rs-orange)]" /> Export CSV
        </button>
      </div>

      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5">
        <h2 className="text-sm font-bold mb-4">Open vs critical hazards by demo ward</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scorecards}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--rs-border)" />
              <XAxis dataKey="ward_name" tick={{ fontSize: 11 }} interval={0} angle={-22} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="open_hazards" name="Open" fill="#142536" radius={[4, 4, 0, 0]} />
              <Bar dataKey="critical_open" name="Critical" fill="#DC2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
