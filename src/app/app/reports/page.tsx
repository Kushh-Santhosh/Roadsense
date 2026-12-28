'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Flag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { getQueuedReports, flushOfflineReportQueue } from '@/lib/offline/reportQueue';
import {
  formatRelativeTime,
  HAZARD_CATEGORIES,
  TRUST_STATUS_LABELS,
  type HazardCategory,
  type TrustStatus,
} from '@/types/roadsense';

interface MyReportRow {
  id: string;
  hazard_id: string;
  category: HazardCategory;
  severity: string;
  created_at: string;
  hazards?: {
    address: string;
    trust_status: TrustStatus;
    reports_count: number;
  } | null;
}

interface SensorCandidateRow {
  id: string;
  peak_g: number;
  speed_kmh: number;
  status: string;
  created_at: string;
}

const PROGRESS_STAGES = [
  'Reported',
  'Confirmed',
  'Assigned',
  'Fixed',
  'You confirmed',
] as const;

function progressIndexForStatus(status: TrustStatus): number {
  switch (status) {
    case 'NEWLY_REPORTED':
      return 0;
    case 'COMMUNITY_CORROBORATED':
    case 'RECENTLY_CONFIRMED':
    case 'DISPUTED':
    case 'STALE_NEEDS_RECONFIRMATION':
      return 1;
    case 'UNDER_REVIEW':
      return 2;
    case 'RESOLUTION_SUBMITTED':
      return 3;
    case 'CONFIRMED_RESOLVED':
      return 4;
    default:
      return 0;
  }
}

export default function MyReportsPage() {
  const queryClient = useQueryClient();
  const [offlineCount, setOfflineCount] = useState(0);

  useEffect(() => {
    getQueuedReports().then((q) => setOfflineCount(q.length));
  }, []);

  const { data: reports = [], isLoading } = useQuery<MyReportRow[]>({
    queryKey: ['my-reports'],
    queryFn: async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];
      const { data } = await supabase
        .from('hazard_reports')
        .select('id, hazard_id, category, severity, created_at, hazards(address, trust_status, reports_count)')
        .eq('reporter_id', user.id)
        .order('created_at', { ascending: false })
        .limit(40);
      return (data as unknown as MyReportRow[]) ?? [];
    },
  });

  const { data: candidates = [] } = useQuery<SensorCandidateRow[]>({
    queryKey: ['my-sensor-candidates'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('sensor_candidates')
        .select('id, peak_g, speed_kmh, status, created_at')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      return (data as SensorCandidateRow[]) ?? [];
    },
  });

  const dismissCandidate = async (id: string) => {
    const supabase = createClient();
    await supabase.from('sensor_candidates').update({ status: 'dismissed' }).eq('id', id);
    queryClient.invalidateQueries({ queryKey: ['my-sensor-candidates'] });
    toast.success('Bump candidate dismissed.');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">My reports</h1>
          <p className="text-sm text-[var(--rs-text-muted)]">
            Track each hazard from your submission through repair confirmation.
          </p>
        </div>
        <Link
          href="/app/report"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
        >
          <Flag className="h-4 w-4" />
          <span>New report</span>
        </Link>
      </div>

      {offlineCount > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          <span>{offlineCount} report(s) waiting to send.</span>
          <button
            type="button"
            onClick={async () => {
              const sent = await flushOfflineReportQueue();
              const remaining = (await getQueuedReports()).length;
              setOfflineCount(remaining);
              if (sent > 0) {
                toast.success(`Sent ${sent} queued report(s).`);
                queryClient.invalidateQueries({ queryKey: ['my-reports'] });
              }
            }}
            className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Retry now
          </button>
        </div>
      )}

      {candidates.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-[var(--rs-text)]">
            Post-ride bump candidates to review
          </h2>
          <div className="space-y-2">
            {candidates.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4"
              >
                <div className="text-sm">
                  <p className="font-semibold">
                    Sharp bump ({c.peak_g.toFixed(1)} g at {c.speed_kmh} km/h)
                  </p>
                  <p className="text-xs text-[var(--rs-text-muted)]">
                    Sensor candidate · {formatRelativeTime(c.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/app/report"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--rs-orange)] px-3 text-xs font-bold text-[#142536]"
                  >
                    <Check className="h-3.5 w-3.5" /> Report it
                  </Link>
                  <button
                    type="button"
                    onClick={() => dismissCandidate(c.id)}
                    aria-label="Dismiss bump candidate"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--rs-border)] text-[var(--rs-text-muted)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        {isLoading ? (
          <div className="h-28 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] animate-pulse" />
        ) : reports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--rs-border)] bg-[var(--rs-surface)] p-8 text-center space-y-2">
            <p className="text-sm font-semibold">No reports yet</p>
            <p className="text-xs text-[var(--rs-text-muted)]">
              Spot a pothole or waterlogged stretch when stopped? Report it in three taps to warn
              riders behind you.
            </p>
          </div>
        ) : (
          reports.map((r) => {
            const st = r.hazards?.trust_status ?? 'NEWLY_REPORTED';
            const stageIdx = progressIndexForStatus(st);
            return (
              <article
                key={r.id}
                className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold">
                      {HAZARD_CATEGORIES[r.category]?.label ?? r.category}
                    </h3>
                    <p className="text-xs text-[var(--rs-text-muted)]">
                      {r.hazards?.address ?? 'Bengaluru'} · {formatRelativeTime(r.created_at)}
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--rs-text-muted)]">
                    {TRUST_STATUS_LABELS[st]}
                  </span>
                </div>

                {/* Goal-gradient progress track */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-5 gap-1">
                    {PROGRESS_STAGES.map((label, idx) => (
                      <div key={label} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-full ${
                            idx <= stageIdx
                              ? 'bg-[var(--rs-orange)]'
                              : 'bg-[var(--rs-surface-muted)]'
                          }`}
                        />
                        <p className="text-[10px] leading-tight text-[var(--rs-text-muted)]">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
