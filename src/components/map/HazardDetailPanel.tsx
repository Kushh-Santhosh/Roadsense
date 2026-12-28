'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { haversineDistanceM, type LatLng } from '@/lib/geo';
import { CategoryGlyph } from '@/components/map/HazardPin';
import {
  formatRelativeTime,
  HAZARD_CATEGORIES,
  SEVERITY_HEX,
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
  const pinColor = SEVERITY_HEX[hazard.severity];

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
          ? 'Confirmed active — riders nearby see the fresh update.'
          : 'Fix confirmation recorded.',
      );
      onUpdated?.();
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Apple Maps-style place header */}
      <div className="flex items-start gap-3.5">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
          style={{ backgroundColor: pinColor }}
        >
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <CategoryGlyph category={hazard.category} />
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 className="font-display text-xl font-bold leading-tight tracking-tight text-[var(--rs-text)]">
            {catMeta?.label ?? hazard.category}
          </h2>
          <p className="text-sm text-[var(--rs-text-muted)] truncate">
            {hazard.landmark || hazard.address}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
            >
              {TRUST_STATUS_LABELS[hazard.trust_status]}
            </span>
            <span className="text-[11px] font-medium capitalize text-[var(--rs-text-muted)]">
              {hazard.severity}
              {hazard.is_demo ? ' · Demo' : ''}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close hazard details"
          className="rs-pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Apple Maps-style action row */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={voting}
          onClick={() => submitVote('still_there')}
          className="rs-pressable flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--rs-navy)] px-3 text-sm font-semibold text-white hover:bg-[var(--rs-navy-elevated)] disabled:opacity-60"
        >
          <ThumbsUp className="h-4 w-4 text-[var(--rs-orange)]" />
          <span>Still there · {localStill}</span>
        </button>
        <button
          type="button"
          disabled={voting}
          onClick={() => submitVote('gone')}
          className="rs-pressable flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--rs-surface-muted)] px-3 text-sm font-semibold text-[var(--rs-text)] hover:bg-[var(--rs-surface-hover)] disabled:opacity-60"
        >
          <ThumbsDown className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>It&apos;s gone · {localGone}</span>
        </button>
      </div>

      {/* Key telemetry strip separated by hairlines (no nested cards) */}
      <div className="grid grid-cols-3 divide-x divide-[var(--rs-border)] border-y border-[var(--rs-border)] py-3 text-center">
        <div>
          <p className="text-[11px] text-[var(--rs-text-muted)] flex items-center justify-center gap-1">
            <Clock className="h-3 w-3" /> Freshness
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
            {distanceM !== null
              ? distanceM < 1000
                ? `${distanceM} m`
                : `${(distanceM / 1000).toFixed(1)} km`
              : '—'}
          </p>
        </div>
      </div>

      {/* Waterlogging honest copy */}
      {hazard.category === 'waterlogged_road' && (
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Waterlogged road ahead. Road surface may be uneven. Proceed carefully.</span>
        </div>
      )}

      {/* Photo honesty notice */}
      {!hazard.primary_photo_path && (
        <p className="text-xs text-[var(--rs-text-muted)]">
          {hazard.is_demo
            ? 'Demo record — no real road photograph attached. Reporter displayed anonymously as A rider.'
            : 'No photograph attached to this report. Reporter displayed anonymously as A rider.'}
        </p>
      )}

      {/* Ward & quick route link */}
      <div className="flex items-center justify-between gap-3 border-t border-[var(--rs-border)] pt-4 text-xs">
        <div className="flex items-start gap-2.5 min-w-0">
          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rs-orange-ink)]" />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--rs-text)] truncate">
              {hazard.ward_name ? `${hazard.ward_name} Ward` : 'Bengaluru Ward'}
            </p>
            <p className="text-[var(--rs-text-muted)] truncate">
              {hazard.corporation_name ?? 'Greater Bengaluru demo corporation'}
            </p>
          </div>
        </div>
        <Link
          href="/app/route"
          className="rs-pressable inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--rs-surface-muted)] px-3 font-semibold text-[var(--rs-text)]"
        >
          <Navigation className="h-3.5 w-3.5 text-[var(--rs-orange-ink)]" />
          <span>Route</span>
        </Link>
      </div>

      {/* Trust timeline */}
      <div className="space-y-2.5 border-t border-[var(--rs-border)] pt-4">
        <h3 className="text-xs font-semibold text-[var(--rs-text-muted)]">Trust timeline</h3>
        <ol className="space-y-2.5 text-xs">
          {events.length === 0 ? (
            <li className="flex items-center gap-2 text-[var(--rs-text-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--rs-orange-ink)]" />
              <span>
                Reported {formatRelativeTime(hazard.first_reported_at)} · Confirmed{' '}
                {formatRelativeTime(hazard.last_confirmed_at)}
              </span>
            </li>
          ) : (
            events.map((ev) => (
              <li key={ev.id} className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-[var(--rs-text)] capitalize">
                  {ev.event.replaceAll('_', ' ')}
                </span>
                <span className="font-mono text-[11px] text-[var(--rs-text-muted)] shrink-0">
                  {formatRelativeTime(ev.created_at)}
                </span>
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  );
}
