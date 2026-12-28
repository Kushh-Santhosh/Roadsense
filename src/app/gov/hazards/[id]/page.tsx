'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, ShieldOff, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import {
  formatRelativeTime,
  HAZARD_CATEGORIES,
  TRUST_STATUS_LABELS,
  type HazardCategory,
  type TrustStatus,
} from '@/types/roadsense';

export default function GovHazardCaseFilePage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [rejectReason, setRejectReason] = useState('');

  const { data: myWardIds = [], isLoading: loadingWards } = useQuery<string[]>({
    queryKey: ['my-jurisdiction-wards'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase.rpc('my_jurisdiction_ward_ids');
      return (data as string[]) ?? [];
    },
  });

  const { data: hazard, isLoading: loadingHazard } = useQuery({
    queryKey: ['gov-hazard-detail', id],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('hazards')
        .select('id, category, severity, address, landmark, ward_id, trust_status, reports_count, still_there_count, gone_count, last_confirmed_at, is_demo, wards(name)')
        .eq('id', id)
        .maybeSingle();
      return data as unknown as {
        id: string;
        category: HazardCategory;
        severity: string;
        address: string;
        landmark: string | null;
        ward_id: string | null;
        trust_status: TrustStatus;
        reports_count: number;
        still_there_count: number;
        gone_count: number;
        last_confirmed_at: string;
        is_demo: boolean;
        wards?: { name: string } | null;
      } | null;
    },
  });

  if (loadingWards || loadingHazard) {
    return <div className="h-48 rounded-2xl border border-[var(--rs-border)] rs-skeleton" />;
  }

  if (!hazard) {
    return (
      <div className="max-w-lg rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 space-y-3">
        <h1 className="font-display text-lg font-bold">Hazard not found</h1>
        <Link href="/gov/queue" className="text-sm font-semibold text-[var(--rs-orange-ink)] hover:underline">
          Back to queue
        </Link>
      </div>
    );
  }

  // Enforce clean cross-ward denial UI (matches Postgres RLS)
  if (!hazard.ward_id || !myWardIds.includes(hazard.ward_id)) {
    return (
      <div className="max-w-lg rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 space-y-3">
        <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
          <ShieldOff className="h-6 w-6" />
          <h1 className="font-display text-lg font-bold text-[var(--rs-text)]">Not in your wards</h1>
        </div>
        <p className="text-sm text-[var(--rs-text-muted)]">
          This hazard belongs to <strong>{hazard.wards?.name ?? 'another'} Ward</strong>, which is
          outside your assigned jurisdiction. Officers can only inspect and act on hazards in their
          own wards.
        </p>
        <Link
          href="/gov/queue"
          className="rs-pressable inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--rs-navy)] px-4 text-sm font-semibold text-white dark:bg-[#F8FAFC] dark:text-[#111D2B]"
        >
          <ArrowLeft className="h-4 w-4" /> Return to my queue
        </Link>
      </div>
    );
  }

  const handleVerify = async () => {
    const supabase = createClient();
    const { error } = await supabase.rpc('gov_verify_hazard', { p_hazard_id: hazard.id });
    if (error) toast.error(error.message);
    else {
      toast.success('Verified hazard.');
      queryClient.invalidateQueries({ queryKey: ['gov-hazard-detail', id] });
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error('Provide a reason before rejecting.');
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.rpc('gov_reject_hazard', {
      p_hazard_id: hazard.id,
      p_reason: rejectReason.trim(),
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Rejected with reason logged to audit trail.');
      queryClient.invalidateQueries({ queryKey: ['gov-hazard-detail', id] });
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/gov/queue" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to queue
      </Link>

      <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--rs-orange-ink)]">
              {hazard.wards?.name ?? 'Ward'} · {TRUST_STATUS_LABELS[hazard.trust_status]}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
              {HAZARD_CATEGORIES[hazard.category]?.label ?? hazard.category}
            </h1>
            <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
              {hazard.landmark ? `${hazard.landmark} · ` : ''}
              {hazard.address}
            </p>
          </div>
          <span className="rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3 py-1 text-xs font-semibold capitalize">
            {hazard.severity}
          </span>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[var(--rs-border)] border-y border-[var(--rs-border)] py-3 text-center text-xs">
          <div>
            <p className="text-[var(--rs-text-muted)]">Reports</p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums">{hazard.reports_count}</p>
          </div>
          <div>
            <p className="text-[var(--rs-text-muted)]">Still there / Gone</p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums">
              {hazard.still_there_count} / {hazard.gone_count}
            </p>
          </div>
          <div>
            <p className="text-[var(--rs-text-muted)]">Last confirmed</p>
            <p className="mt-0.5 font-mono text-sm font-bold">{formatRelativeTime(hazard.last_confirmed_at)}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleVerify}
            className="rs-pressable inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--rs-orange)] px-5 text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
          >
            <CheckCircle2 className="h-4 w-4" /> Verify hazard
          </button>
        </div>

        <div className="border-t border-[var(--rs-border)] pt-4 space-y-2">
          <label htmlFor="reject-reason" className="block text-xs font-semibold text-[var(--rs-text-muted)]">
            Reject with reason
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Duplicate of adjacent work order"
              className="min-h-11 flex-1 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-bg)] px-3.5 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--rs-orange)]/40"
            />
            <button
              type="button"
              onClick={handleReject}
              className="rs-pressable inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-red-300 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
            >
              <XCircle className="h-4 w-4" /> Reject
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
