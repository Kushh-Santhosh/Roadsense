'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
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

export default function GovQueuePage() {
  const queryClient = useQueryClient();
  const [savedView, setSavedView] = useState<'all' | 'new' | 'critical' | 'waterlogging'>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<QueueHazardRow | null>(null);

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

  const verifyHazard = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.rpc('gov_verify_hazard', { p_hazard_id: id });
    if (error) toast.error(error.message);
    else {
      toast.success('Hazard verified and moved to Under review.');
      queryClient.invalidateQueries({ queryKey: ['gov-queue-hazards'] });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Report Queue</h1>
          <p className="text-xs text-[var(--rs-text-muted)]">
            Showing {filtered.length} hazards inside your assigned wards. Click a row to inspect.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3">
          <Search className="h-4 w-4 text-[var(--rs-text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by road or ward"
            className="min-h-10 bg-transparent text-sm focus:outline-none"
          />
        </div>
      </div>

      {/* Saved views (Hick's law) */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All in my wards' },
          { key: 'new', label: 'New today' },
          { key: 'critical', label: 'Critical' },
          { key: 'waterlogging', label: 'Waterlogging' },
        ].map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => setSavedView(v.key as typeof savedView)}
            className={`min-h-10 rounded-full border px-3.5 text-xs font-semibold ${
              savedView === v.key
                ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)] text-[#142536]'
                : 'border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-text-muted)]'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className={`${selected ? 'xl:col-span-8' : 'xl:col-span-12'} overflow-x-auto rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)]`}>
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60 text-xs font-semibold text-[var(--rs-text-muted)]">
              <tr>
                <th className="px-4 py-3">Hazard</th>
                <th className="px-4 py-3">Ward</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reports</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rs-border)]">
              {filtered.map((h) => (
                <tr
                  key={h.id}
                  onClick={() => setSelected(h)}
                  className={`cursor-pointer hover:bg-[var(--rs-surface-muted)]/40 ${
                    selected?.id === h.id ? 'bg-[var(--rs-surface-muted)]/70' : ''
                  }`}
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--rs-text)]">
                      {HAZARD_CATEGORIES[h.category]?.label ?? h.category}
                    </p>
                    <p className="text-xs text-[var(--rs-text-muted)]">
                      {h.landmark || h.address}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--rs-text-muted)]">{h.ward_name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs capitalize font-medium">{h.severity}</td>
                  <td className="px-4 py-3 text-xs">{TRUST_STATUS_LABELS[h.trust_status]}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">{h.reports_count}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--rs-text-muted)]">
                    {formatRelativeTime(h.last_confirmed_at)}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--rs-text-muted)]">
                    No hazards match this filter in your assigned wards.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Side detail panel */}
        {selected && (
          <aside className="xl:col-span-4 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4">
            <div>
              <p className="text-xs text-[var(--rs-text-muted)]">{selected.ward_name} Ward</p>
              <h2 className="text-lg font-bold">
                {HAZARD_CATEGORIES[selected.category]?.label ?? selected.category}
              </h2>
              <p className="text-sm text-[var(--rs-text-muted)]">{selected.address}</p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => verifyHazard(selected.id)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] text-sm font-bold text-[#142536]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Verify hazard</span>
              </button>
              <Link
                href={`/gov/hazards/${selected.id}`}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--rs-border)] text-sm font-semibold"
              >
                <span>Open full case file</span>
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
