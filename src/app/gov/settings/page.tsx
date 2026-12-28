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
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">SLA Policy Settings (Demo Defaults)</h1>
        <p className="text-xs text-[var(--rs-text-muted)]">
          Overdue work orders automatically escalate to the division head every 15 minutes via
          pg_cron.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60 text-xs font-semibold text-[var(--rs-text-muted)]">
            <tr>
              <th className="px-4 py-3">Corporation</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Respond SLA</th>
              <th className="px-4 py-3">Fix SLA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rs-border)]">
            {policies.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono text-xs">{p.corporations?.short_code ?? 'ALL'}</td>
                <td className="px-4 py-3 text-xs capitalize font-semibold">{p.severity}</td>
                <td className="px-4 py-3 text-xs text-[var(--rs-text-muted)]">
                  {p.category ? p.category.replaceAll('_', ' ') : 'All categories'}
                </td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums">{p.respond_hours}h</td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums">{p.fix_hours}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
