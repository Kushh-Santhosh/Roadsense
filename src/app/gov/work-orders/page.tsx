'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { HAZARD_CATEGORIES, type HazardCategory } from '@/types/roadsense';

interface WoItem {
  id: string;
  hazard_id: string;
  status: string;
  priority: string;
  escalated: boolean;
  notes: string | null;
  hazards?: { category: HazardCategory; address: string } | null;
}

const COLUMNS = [
  { key: 'new', label: 'New' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'repair_done', label: 'Repair done' },
  { key: 'closed', label: 'Closed' },
] as const;

export default function GovWorkOrdersPage() {
  const queryClient = useQueryClient();

  const { data: items = [] } = useQuery<WoItem[]>({
    queryKey: ['gov-wo-board'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('work_orders')
        .select('id, hazard_id, status, priority, escalated, notes, hazards(category, address)')
        .order('escalated', { ascending: false });
      return (data as unknown as WoItem[]) ?? [];
    },
  });

  const advance = async (wo: WoItem, nextStatus: string) => {
    const supabase = createClient();
    const { error } = await supabase.rpc('gov_transition_work_order', {
      p_work_order_id: wo.id,
      p_next_status: nextStatus,
    });
    if (error) toast.error(error.message);
    else {
      toast.success(`Moved work order to ${nextStatus.replaceAll('_', ' ')}.`);
      queryClient.invalidateQueries({ queryKey: ['gov-wo-board'] });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Work Orders Board</h1>
        <p className="text-xs text-[var(--rs-text-muted)]">
          Repair done sets the hazard to awaiting rider confirmation; it closes only after riders
          confirm the fix.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {COLUMNS.map((col) => {
          const colItems = items.filter((i) => i.status === col.key);
          return (
            <div
              key={col.key}
              className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/50 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold text-[var(--rs-text)]">{col.label}</h2>
                <span className="font-mono text-xs text-[var(--rs-text-muted)]">{colItems.length}</span>
              </div>
              {colItems.map((wo) => (
                <div
                  key={wo.id}
                  className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-3 space-y-2"
                >
                  <Link href={`/gov/hazards/${wo.hazard_id}`} className="block space-y-0.5">
                    <p className="text-xs font-bold">
                      {wo.hazards ? HAZARD_CATEGORIES[wo.hazards.category]?.label : 'Hazard'}
                    </p>
                    <p className="text-[11px] text-[var(--rs-text-muted)] line-clamp-2">
                      {wo.hazards?.address ?? wo.notes}
                    </p>
                  </Link>
                  {wo.escalated && (
                    <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
                      Overdue
                    </span>
                  )}
                  {col.key === 'new' && (
                    <button
                      type="button"
                      onClick={() => advance(wo, 'assigned')}
                      className="w-full rounded-lg bg-[var(--rs-navy)] py-1.5 text-[11px] font-semibold text-white"
                    >
                      Assign crew
                    </button>
                  )}
                  {col.key === 'assigned' && (
                    <button
                      type="button"
                      onClick={() => advance(wo, 'in_progress')}
                      className="w-full rounded-lg bg-[var(--rs-orange)] py-1.5 text-[11px] font-bold text-[#142536]"
                    >
                      Start repair
                    </button>
                  )}
                  {col.key === 'in_progress' && (
                    <button
                      type="button"
                      onClick={() => advance(wo, 'repair_done')}
                      className="w-full rounded-lg bg-emerald-600 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Mark repair done
                    </button>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
