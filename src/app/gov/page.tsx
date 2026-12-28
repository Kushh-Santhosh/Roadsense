'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { HAZARD_CATEGORIES, TRUST_STATUS_LABELS, type HazardCategory, type TrustStatus } from '@/types/roadsense';

interface WorkOrderRow {
  id: string;
  hazard_id: string;
  status: string;
  priority: string;
  escalated: boolean;
  fix_due_at: string | null;
  notes: string | null;
  hazards?: { category: HazardCategory; address: string; trust_status: TrustStatus } | null;
}

const PRIORITY_DOT: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-amber-500',
  moderate: 'bg-yellow-500',
};

export default function GovOverviewPage() {
  const { data } = useQuery<{ workOrders: WorkOrderRow[]; dueSoonCount: number }>({
    queryKey: ['gov-overview-wos'],
    queryFn: async () => {
      const supabase = createClient();
      const { data: rows } = await supabase
        .from('work_orders')
        .select('id, hazard_id, status, priority, escalated, fix_due_at, notes, hazards(category, address, trust_status)')
        .order('escalated', { ascending: false })
        .order('fix_due_at', { ascending: true });
      const workOrders = (rows as unknown as WorkOrderRow[]) ?? [];
      const nowMs = Date.now();
      const dueSoonCount = workOrders.filter((w) => {
        if (['closed', 'rejected'].includes(w.status) || !w.fix_due_at) return false;
        const diff = new Date(w.fix_due_at).getTime() - nowMs;
        return diff > 0 && diff <= 24 * 60 * 60 * 1000;
      }).length;
      return { workOrders, dueSoonCount };
    },
  });

  const workOrders = data?.workOrders ?? [];
  const openWos = workOrders.filter((w) => !['closed', 'rejected'].includes(w.status));
  const overdueWos = openWos.filter((w) => w.escalated);
  const dueSoonCount = data?.dueSoonCount ?? 0;
  const repairDone = workOrders.filter((w) => w.status === 'repair_done');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Ward Operations Overview
          </h1>
          <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
            Scoped strictly to your assigned jurisdiction via Postgres Row Level Security.
          </p>
        </div>
        <Link
          href="/gov/queue"
          className="rs-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--rs-orange)] px-4 text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
        >
          <span>Open queue</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Vercel/Linear hairline metric strip (no bloated 4-card boxes) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--rs-border)] rounded-2xl border border-[var(--rs-border)] overflow-hidden">
        {[
          { label: 'Open work orders', value: openWos.length, meta: 'In your scope', accent: false },
          { label: 'SLA due within 24h', value: dueSoonCount, meta: 'Demo policy', accent: false },
          { label: 'Overdue escalations', value: overdueWos.length, meta: 'Division head queue', accent: true },
          { label: 'Repair done', value: repairDone.length, meta: 'Awaiting rider confirm', accent: false },
        ].map((m) => (
          <div key={m.label} className="bg-[var(--rs-surface)] p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--rs-text-muted)]">{m.label}</p>
            <p
              className={`mt-1.5 font-mono text-3xl font-bold tabular-nums tracking-tight ${
                m.accent && m.value > 0 ? 'text-red-600 dark:text-red-400' : 'text-[var(--rs-text)]'
              }`}
            >
              {m.value}
            </p>
            <p className="mt-1 text-[11px] text-[var(--rs-text-muted)]">{m.meta}</p>
          </div>
        ))}
      </div>

      {/* Dense calm Linear-style action list */}
      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] overflow-hidden">
        <div className="border-b border-[var(--rs-border)] px-5 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Needs your action</h2>
          <Link href="/gov/work-orders" className="text-xs font-semibold text-[var(--rs-orange-ink)] hover:underline">
            Board view
          </Link>
        </div>
        {openWos.length === 0 ? (
          <p className="p-6 text-sm text-[var(--rs-text-muted)]">
            No open work orders in your assigned jurisdiction right now.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--rs-border)]">
            {openWos.slice(0, 10).map((wo) => (
              <li key={wo.id}>
                <Link
                  href={`/gov/hazards/${wo.hazard_id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--rs-surface-muted)]/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${PRIORITY_DOT[wo.priority] ?? 'bg-slate-400'}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[var(--rs-text)]">
                        {wo.hazards ? HAZARD_CATEGORIES[wo.hazards.category]?.label : 'Road hazard'}
                        <span className="font-normal text-[var(--rs-text-muted)]">
                          {' · '}
                          {wo.hazards?.address ?? wo.notes ?? 'Bengaluru'}
                        </span>
                      </p>
                      <p className="text-[11px] text-[var(--rs-text-muted)] capitalize">
                        {wo.status.replaceAll('_', ' ')}
                        {wo.hazards &&
                        !TRUST_STATUS_LABELS[wo.hazards.trust_status]
                          .toLowerCase()
                          .startsWith(wo.status.replaceAll('_', ' '))
                          ? ` · ${TRUST_STATUS_LABELS[wo.hazards.trust_status]}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {wo.escalated && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-950 dark:text-red-200">
                        Overdue
                      </span>
                    )}
                    <span className="hidden sm:inline font-mono text-[11px] capitalize text-[var(--rs-text-muted)]">
                      {wo.priority}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
