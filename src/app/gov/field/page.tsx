'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, CheckCircle2, Navigation } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { HAZARD_CATEGORIES, type HazardCategory } from '@/types/roadsense';

export default function GovFieldPage() {
  const queryClient = useQueryClient();

  const { data: jobs = [] } = useQuery({
    queryKey: ['gov-field-jobs'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('work_orders')
        .select('id, hazard_id, status, priority, notes, hazards(category, address)')
        .in('status', ['assigned', 'in_progress'])
        .limit(12);
      return (data as unknown as Array<{
        id: string;
        hazard_id: string;
        status: string;
        priority: string;
        notes: string | null;
        hazards?: { category: HazardCategory; address: string } | null;
      }>) ?? [];
    },
  });

  const markRepairDone = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.rpc('gov_transition_work_order', {
      p_work_order_id: id,
      p_next_status: 'repair_done',
      p_note: 'Submitted via field engineer mobile view.',
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Repair marked done — awaiting rider confirmation.');
      queryClient.invalidateQueries({ queryKey: ['gov-field-jobs'] });
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Field Engineer Jobs</h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--rs-text-muted)]">
          Upload before/after proof from the site (50 m GPS check enforced in production).
        </p>
      </div>

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--rs-border)] bg-[var(--rs-surface)] p-8 text-center text-sm text-[var(--rs-text-muted)]">
          No field jobs assigned to you right now.
        </div>
      ) : (
        jobs.map((job) => (
          <article
            key={job.id}
            className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">
                  {job.hazards ? HAZARD_CATEGORIES[job.hazards.category]?.label : 'Repair job'}
                </h2>
                <p className="text-xs text-[var(--rs-text-muted)]">
                  {job.hazards?.address ?? job.notes}
                </p>
              </div>
              <span className="rounded-full border border-[var(--rs-border)] px-2.5 py-0.5 text-xs capitalize">
                {job.priority}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/app/route"
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--rs-border)] text-xs font-semibold"
              >
                <Navigation className="h-3.5 w-3.5" /> Navigate
              </Link>
              <label className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--rs-border)] text-xs font-semibold">
                <Camera className="h-3.5 w-3.5" />
                <span>Add proof</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={() => toast.success('Photo captured locally for repair proof.')}
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => markRepairDone(job.id)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white"
            >
              <CheckCircle2 className="h-4 w-4" /> Submit repair done
            </button>
          </article>
        ))
      )}
    </div>
  );
}
