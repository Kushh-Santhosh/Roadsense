'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Search } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import {
  formatRelativeTime,
  HAZARD_CATEGORIES,
  TRUST_STATUS_LABELS,
  type HazardCategory,
  type HazardSeverity,
  type TrustStatus,
} from '@/types/roadsense';

interface QueueHazardRow {
  id: string;
  category: HazardCategory;
  severity: HazardSeverity;
  address: string;
  landmark: string | null;
  ward_id: string | null;
  ward_name: string | null;
  trust_status: TrustStatus;
  reports_count: number;
  last_confirmed_at: string;
  is_demo: boolean;
}

const SEV_DOT: Record<HazardSeverity, string> = {
  critical: 'bg-red-500',
  high: 'bg-amber-500',
  moderate: 'bg-yellow-500',
};

export default function GovQueuePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [savedView, setSavedView] = useState<'all' | 'new' | 'critical' | 'waterlogging'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: myWardIds = [] } = useQuery<string[]>({
    queryKey: ['my-jurisdiction-wards'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase.rpc('my_jurisdiction_ward_ids');
      return (data as string[]) ?? [];
    },
  });

  const { data: hazards = [] } = useQuery<QueueHazardRow[]>({
    queryKey: ['gov-queue-hazards', myWardIds.join(',')],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase.rpc('hazards_in_view', {
        min_lng: 77.35,
        min_lat: 12.75,
        max_lng: 77.85,
        max_lat: 13.2,
        p_include_resolved: true,
      });
      const all = (data as QueueHazardRow[]) ?? [];
      if (myWardIds.length === 0) return [];
      return all.filter((h) => h.ward_id && myWardIds.includes(h.ward_id));
    },
  });

  const filtered = useMemo(() => {
    return hazards.filter((h) => {
      if (savedView === 'new' && h.trust_status !== 'NEWLY_REPORTED') return false;
      if (savedView === 'critical' && h.severity !== 'critical') return false;
      if (savedView === 'waterlogging' && h.category !== 'waterlogged_road') return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          h.address.toLowerCase().includes(q) ||
          (h.landmark ?? '').toLowerCase().includes(q) ||
          (h.ward_name ?? '').toLowerCase().includes(q) ||
          h.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [hazards, savedView, query]);

  const selected = filtered.find((h) => h.id === selectedId) ?? null;

  const verifyHazard = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.rpc('gov_verify_hazard', { p_hazard_id: id });
    if (error) toast.error(error.message);
    else {
      toast.success('Hazard verified and moved to Under review.');
      queryClient.invalidateQueries({ queryKey: ['gov-queue-hazards'] });
    }
  };

  // Linear-style instant keyboard navigation (J/K move, V verify, Enter open) — zero animation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (filtered.length === 0) return;

      const idx = filtered.findIndex((h) => h.id === selectedId);
      if (e.key.toLowerCase() === 'j') {
        setSelectedId(filtered[Math.min(filtered.length - 1, idx + 1)]?.id ?? null);
      } else if (e.key.toLowerCase() === 'k') {
        setSelectedId(filtered[Math.max(0, idx <= 0 ? 0 : idx - 1)]?.id ?? null);
      } else if (e.key.toLowerCase() === 'v' && selectedId) {
        void verifyHazard(selectedId);
      } else if (e.key === 'Enter' && selectedId) {
        router.push(`/gov/hazards/${selectedId}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Report Queue</h1>
          <p className="text-xs text-[var(--rs-text-muted)]">
            {filtered.length} hazards in your wards · press{' '}
            <kbd className="rounded bg-[var(--rs-surface-muted)] px-1 font-mono text-[10px]">J</kbd>/
            <kbd className="rounded bg-[var(--rs-surface-muted)] px-1 font-mono text-[10px]">K</kbd> to move,{' '}
            <kbd className="rounded bg-[var(--rs-surface-muted)] px-1 font-mono text-[10px]">V</kbd> to verify
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3.5">
          <Search className="h-3.5 w-3.5 text-[var(--rs-text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter road or ward"
            className="min-h-9 bg-transparent text-base md:text-xs focus:outline-none"
          />
        </div>
      </div>

      {/* Saved view pills */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: 'all', label: 'All' },
          { key: 'new', label: 'New today' },
          { key: 'critical', label: 'Critical' },
          { key: 'waterlogging', label: 'Waterlogging' },
        ].map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => setSavedView(v.key as typeof savedView)}
            className={`rs-pressable min-h-8 rounded-full px-3.5 text-xs font-semibold ${
              savedView === v.key
                ? 'bg-[var(--rs-navy)] text-white dark:bg-[#F8FAFC] dark:text-[#111D2B]'
                : 'bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div
          className={`${
            selected ? 'xl:col-span-8' : 'xl:col-span-12'
          } overflow-x-auto rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)]`}
        >
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="border-b border-[var(--rs-border)] text-[11px] font-medium text-[var(--rs-text-muted)]">
              <tr>
                <th className="px-4 py-2.5">Hazard</th>
                <th className="px-4 py-2.5">Ward</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Reports</th>
                <th className="px-4 py-2.5 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rs-border)]">
              {filtered.map((h) => {
                const active = selectedId === h.id;
                return (
                  <tr
                    key={h.id}
                    onClick={() => setSelectedId(h.id)}
                    className={`cursor-pointer transition-colors ${
                      active ? 'bg-[var(--rs-surface-muted)]' : 'hover:bg-[var(--rs-surface-muted)]/45'
                    }`}
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${SEV_DOT[h.severity]}`}
                          aria-label={h.severity}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--rs-text)]">
                            {HAZARD_CATEGORIES[h.category]?.label ?? h.category}
                          </p>
                          <p className="truncate text-[11px] text-[var(--rs-text-muted)]">
                            {h.landmark || h.address}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--rs-text-muted)]">
                      {h.ward_name ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--rs-text-secondary)]">
                      {TRUST_STATUS_LABELS[h.trust_status]}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {h.reports_count}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--rs-text-muted)]">
                      {formatRelativeTime(h.last_confirmed_at)}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--rs-text-muted)]">
                    No hazards match this filter in your assigned wards.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Calm Linear inspector rail */}
        {selected && (
          <aside className="xl:col-span-4 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4 h-fit">
            <div>
              <p className="text-xs font-medium text-[var(--rs-text-muted)]">
                {selected.ward_name} Ward · {selected.severity}
              </p>
              <h2 className="font-display text-xl font-bold tracking-tight mt-0.5">
                {HAZARD_CATEGORIES[selected.category]?.label ?? selected.category}
              </h2>
              <p className="text-sm text-[var(--rs-text-muted)]">{selected.address}</p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => verifyHazard(selected.id)}
                className="rs-pressable flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--rs-orange)] text-sm font-bold text-[#142536]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Verify hazard</span>
              </button>
              <Link
                href={`/gov/hazards/${selected.id}`}
                className="rs-pressable flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--rs-surface-muted)] text-sm font-semibold"
              >
                <span>Open case file</span>
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
