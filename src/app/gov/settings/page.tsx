'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';

export default function GovSettingsPage() {
  const { data: policies = [] } = useQuery({
    queryKey: ['gov-sla-policies'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('sla_policies')
        .select('id, severity, category, respond_hours, fix_hours, corporations(short_code)')
        .limit(12);
      return (data as unknown as Array<{
        id: string;
        severity: string;
        category: string | null;
        respond_hours: number;
        fix_hours: number;
        corporations?: { short_code: string } | null;
      }>) ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          SLA Policy Settings (Demo Defaults)
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--rs-text-muted)]">
          Overdue work orders automatically escalate to the division head every 15 minutes via
          pg_cron.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <table className="w-full min-w-[520px] text-left text-[13px]">
          <thead className="border-b border-[var(--rs-border)] text-[11px] font-medium text-[var(--rs-text-muted)]">
            <tr>
              <th className="px-4 py-2.5">Corporation</th>
              <th className="px-4 py-2.5">Severity</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5 text-right">Respond SLA</th>
              <th className="px-4 py-2.5 text-right">Fix SLA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rs-border)]">
            {policies.map((p) => (
              <tr key={p.id} className="hover:bg-[var(--rs-surface-muted)]/45 transition-colors">
                <td className="px-4 py-2.5 font-mono text-xs">{p.corporations?.short_code ?? 'ALL'}</td>
                <td className="px-4 py-2.5 text-xs capitalize font-semibold">{p.severity}</td>
                <td className="px-4 py-2.5 text-xs text-[var(--rs-text-muted)]">
                  {p.category ? p.category.replaceAll('_', ' ') : 'All categories'}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">{p.respond_hours}h</td>
                <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">{p.fix_hours}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
