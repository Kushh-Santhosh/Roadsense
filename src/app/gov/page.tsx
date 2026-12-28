'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ward Operations Overview</h1>
          <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
            Strictly scoped to your assigned wards/division by Postgres Row Level Security.
          </p>
        </div>
        <Link
          href="/gov/queue"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
        >
          <span>Open report queue</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5">
          <p className="text-sm font-medium text-[var(--rs-text-muted)]">Open work orders</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{openWos.length}</p>
          <p className="mt-1 text-xs text-[var(--rs-text-muted)]">Scoped to your jurisdiction</p>
        </div>
        <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5">
          <p className="text-sm font-medium text-[var(--rs-text-muted)] flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-amber-500" /> SLA due within 24h
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{dueSoonCount}</p>
          <p className="mt-1 text-xs text-[var(--rs-text-muted)]">Demo SLA policy</p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5 dark:border-red-900 dark:bg-red-950/30">
          <p className="text-sm font-medium text-red-800 dark:text-red-200 flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4" /> Overdue escalations
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-900 dark:text-red-100">
            {overdueWos.length}
          </p>
          <p className="mt-1 text-xs text-red-700 dark:text-red-300">Escalated to division head</p>
        </div>
        <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5">
          <p className="text-sm font-medium text-[var(--rs-text-muted)] flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Repair done
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{repairDone.length}</p>
          <p className="mt-1 text-xs text-[var(--rs-text-muted)]">Awaiting rider confirmation</p>
        </div>
      </div>

      {/* Needs your action list */}
      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] overflow-hidden">
        <div className="border-b border-[var(--rs-border)] px-5 py-3.5 flex items-center justify-between">
          <h2 className="text-sm font-bold">Needs your action</h2>
          <Link href="/gov/work-orders" className="text-xs font-semibold text-[var(--rs-orange)] hover:underline">
            View board
          </Link>
        </div>
        {openWos.length === 0 ? (
          <p className="p-6 text-sm text-[var(--rs-text-muted)]">
            No open work orders in your assigned jurisdiction right now.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--rs-border)]">
            {openWos.slice(0, 8).map((wo) => (
              <li key={wo.id}>
                <Link
                  href={`/gov/hazards/${wo.hazard_id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--rs-surface-muted)]/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--rs-text)]">
                      {wo.hazards ? HAZARD_CATEGORIES[wo.hazards.category]?.label : 'Road hazard'} ·{' '}
                      {wo.hazards?.address ?? wo.notes ?? 'Bengaluru'}
                    </p>
                    <p className="text-xs text-[var(--rs-text-muted)] capitalize">
                      {wo.status.replaceAll('_', ' ')} ·{' '}
                      {wo.hazards ? TRUST_STATUS_LABELS[wo.hazards.trust_status] : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {wo.escalated && (
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
                        Overdue · Escalated
                      </span>
                    )}
                    <span className="rounded-full border border-[var(--rs-border)] px-2.5 py-0.5 text-xs font-medium capitalize text-[var(--rs-text-muted)]">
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
