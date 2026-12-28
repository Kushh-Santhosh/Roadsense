'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { haversineDistanceM, type LatLng } from '@/lib/geo';
import {
  formatRelativeTime,
  HAZARD_CATEGORIES,
  TRUST_STATUS_COLORS,
  TRUST_STATUS_LABELS,
  type MapHazard,
} from '@/types/roadsense';

interface HazardEventRow {
  id: string;
  event: string;
  actor_role: string;
  to_status: string | null;
  created_at: string;
}

export function HazardDetailPanel({
  hazard,
  userLocation,
  onClose,
  onUpdated,
}: {
  hazard: MapHazard;
  userLocation?: LatLng | null;
  onClose: () => void;
  onUpdated?: () => void;
}) {
  const [voting, setVoting] = useState(false);
  const [events, setEvents] = useState<HazardEventRow[]>([]);
  const [voteDelta, setVoteDelta] = useState<{ id: string; still: number; gone: number }>({
    id: hazard.id,
    still: 0,
    gone: 0,
  });

  const delta = voteDelta.id === hazard.id ? voteDelta : { id: hazard.id, still: 0, gone: 0 };
  const localStill = hazard.still_there_count + delta.still;
  const localGone = hazard.gone_count + delta.gone;

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase
      .from('hazard_events')
      .select('id, event, actor_role, to_status, created_at')
      .eq('hazard_id', hazard.id)
      .order('created_at', { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (active) setEvents((data as HazardEventRow[]) ?? []);
      });
    return () => {
      active = false;
    };
  }, [hazard.id]);

  const catMeta = HAZARD_CATEGORIES[hazard.category];
  const statusStyle = TRUST_STATUS_COLORS[hazard.trust_status];
  const distanceM = userLocation
    ? Math.round(haversineDistanceM(userLocation, { lat: hazard.lat, lng: hazard.lng }))
    : null;

  const submitVote = async (vote: 'still_there' | 'gone') => {
    setVoting(true);
    setVoteDelta((prev) => {
      const base = prev.id === hazard.id ? prev : { id: hazard.id, still: 0, gone: 0 };
      return vote === 'still_there'
        ? { ...base, still: base.still + 1 }
        : { ...base, gone: base.gone + 1 };
    });

    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('confirm_hazard', {
        p_hazard_id: hazard.id,
        p_vote: vote,
      });
      if (error) {
        setVoteDelta({ id: hazard.id, still: 0, gone: 0 });
        toast.error(error.message);
        return;
      }
      toast.success(
        vote === 'still_there'
          ? 'Thanks — riders nearby will see this is freshly confirmed.'
          : 'Thanks — your fix confirmation was logged.',
      );
      onUpdated?.();
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
            >
              {TRUST_STATUS_LABELS[hazard.trust_status]}
            </span>
            <span className="inline-flex items-center rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-2 py-0.5 text-xs font-medium capitalize text-[var(--rs-text-muted)]">
              {hazard.severity}
            </span>
            {hazard.is_demo && (
              <span className="inline-flex items-center rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--rs-text-muted)]">
                Demo
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold tracking-tight text-[var(--rs-text)]">
            {catMeta?.label ?? hazard.category}
          </h2>
          <p className="text-sm text-[var(--rs-text-muted)]">
            {hazard.landmark ? `${hazard.landmark} · ${hazard.address}` : hazard.address}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close hazard details"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--rs-text-muted)] hover:bg-[var(--rs-surface-muted)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Photo or honest Demo placeholder */}
      {!hazard.primary_photo_path ? (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60 p-4 text-xs text-[var(--rs-text-muted)]">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--rs-orange)]" />
          <span>
            {hazard.is_demo
              ? 'Demo record — no real road photograph attached.'
              : 'No photo attached to this report.'}
          </span>
        </div>
      ) : null}

      {/* Freshness & distance row */}
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/50 p-3 text-center">
        <div>
          <p className="text-[11px] text-[var(--rs-text-muted)] flex items-center justify-center gap-1">
            <Clock className="h-3 w-3" /> Confirmed
          </p>
          <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--rs-text)]">
            {formatRelativeTime(hazard.last_confirmed_at)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--rs-text-muted)]">Reports</p>
          <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--rs-text)]">
            {hazard.reports_count}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--rs-text-muted)] flex items-center justify-center gap-1">
            <MapPin className="h-3 w-3" /> Distance
          </p>
          <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--rs-text)]">
            {distanceM !== null ? `${distanceM < 1000 ? `${distanceM} m` : `${(distanceM / 1000).toFixed(1)} km`}` : '—'}
          </p>
        </div>
      </div>

      {/* Waterlogging honest copy */}
      {hazard.category === 'waterlogged_road' && (
        <p className="rounded-xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          Waterlogged road ahead. Road surface may be uneven. Proceed carefully.
        </p>
      )}

      {/* Community confirm buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={voting}
          onClick={() => submitVote('still_there')}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--rs-navy)] px-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--rs-navy-elevated)] disabled:opacity-60"
        >
          <ThumbsUp className="h-4 w-4 text-[var(--rs-orange)]" />
          <span>Still there ({localStill})</span>
        </button>
        <button
          type="button"
          disabled={voting}
          onClick={() => submitVote('gone')}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 text-sm font-semibold text-[var(--rs-text)] transition-colors hover:bg-[var(--rs-surface-muted)] disabled:opacity-60"
        >
          <ThumbsDown className="h-4 w-4 text-emerald-600" />
          <span>It&apos;s gone ({localGone})</span>
        </button>
      </div>

      {/* Ward jurisdiction info */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-3 text-xs">
        <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rs-orange)]" />
        <div className="space-y-0.5">
          <p className="font-semibold text-[var(--rs-text)]">
            {hazard.ward_name ? `${hazard.ward_name} Ward` : 'Bengaluru Ward'}
          </p>
          <p className="text-[var(--rs-text-muted)]">
            {hazard.corporation_name ?? 'Greater Bengaluru demo corporation'} · Reporter shown as A rider
          </p>
        </div>
      </div>

      {/* Trust timeline */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-[var(--rs-text-muted)]">Trust timeline</h3>
        <ol className="space-y-2 border-l border-[var(--rs-border)] pl-3.5 text-xs">
          {events.length === 0 ? (
            <li className="flex items-center gap-2 text-[var(--rs-text-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--rs-orange)]" />
              <span>
                Reported {formatRelativeTime(hazard.first_reported_at)} · Last confirmed{' '}
                {formatRelativeTime(hazard.last_confirmed_at)}
              </span>
            </li>
          ) : (
            events.map((ev) => (
              <li key={ev.id} className="space-y-0.5">
                <p className="font-medium text-[var(--rs-text)] capitalize">
                  {ev.event.replaceAll('_', ' ')}
                </p>
                <p className="font-mono text-[11px] text-[var(--rs-text-muted)]">
                  {ev.actor_role} · {formatRelativeTime(ev.created_at)}
                </p>
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  );
}
