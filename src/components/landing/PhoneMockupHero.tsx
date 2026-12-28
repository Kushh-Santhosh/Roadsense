'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Navigation, Search } from 'lucide-react';
import type { MapHazard } from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full rs-skeleton" />,
});

interface PreviewRow {
  id: string;
  category: MapHazard['category'];
  severity: MapHazard['severity'];
  trust_status: MapHazard['trust_status'];
  lat: number;
  lng: number;
  landmark: string | null;
}

/**
 * Realistic CSS iPhone 16 Pro frame showcasing the live RoadSense Bengaluru map.
 * Powered strictly by the anonymous public_demo_preview() RPC (rounded coords, demo only).
 */
export function PhoneMockupHero() {
  const [hazards, setHazards] = useState<MapHazard[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/public/preview')
      .then((res) => (res.ok ? res.json() : { hazards: [] }))
      .then((json: { hazards?: PreviewRow[] }) => {
        if (!active || !json.hazards) return;
        const now = new Date().toISOString();
        setHazards(
          json.hazards.slice(0, 18).map((r) => ({
            id: r.id,
            category: r.category,
            severity: r.severity,
            trust_status: r.trust_status,
            lat: r.lat,
            lng: r.lng,
            address: r.landmark || 'Bengaluru (Demo)',
            landmark: r.landmark,
            side_of_road: null,
            ward_id: null,
            ward_name: null,
            corporation_name: null,
            primary_photo_path: null,
            first_reported_at: now,
            last_confirmed_at: now,
            reports_count: 2,
            still_there_count: 2,
            gone_count: 0,
            is_demo: true,
          })),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const criticalCount = hazards.filter((h) => h.severity === 'critical').length;

  return (
    <div className="relative mx-auto w-[288px] sm:w-[304px] select-none">
      {/* Subtle grounded shadow under hardware bezel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 inset-x-6 h-10 rounded-full bg-[#080E16]/25 dark:bg-black/60 blur-2xl"
      />

      {/* Titanium bezel frame */}
      <div className="relative rounded-[48px] bg-[#16191f] p-[9px] shadow-[0_28px_60px_-14px_rgba(8,14,22,0.42)] ring-1 ring-white/12">
        <div className="relative h-[590px] w-full overflow-hidden rounded-[39px] bg-[var(--rs-bg)]">
          {/* Live interactive Bengaluru map */}
          <RoadMap
            center={{ lat: 12.958, lng: 77.632 }}
            zoom={12.1}
            hazards={hazards}
            interactive={false}
            className="h-full w-full"
          />

          {/* Dynamic Island */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-2.5 z-30 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-black"
          />

          {/* Floating search pill inside phone */}
          <div className="pointer-events-none absolute inset-x-3 top-12 z-20 flex items-center gap-2 rounded-full rs-material px-3 py-2 shadow-[var(--rs-shadow-pill)]">
            <Search className="h-3.5 w-3.5 text-[var(--rs-text-muted)]" />
            <span className="text-[11px] font-medium text-[var(--rs-text-muted)]">
              Indiranagar → Koramangala
            </span>
          </div>

          {/* Floating mini peek sheet inside phone */}
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 rounded-[24px] rs-material p-3.5 shadow-[var(--rs-shadow-sheet)]">
            <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-[var(--rs-text-muted)]/35" />
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold leading-tight text-[var(--rs-text)]">
                  {hazards.length > 0 ? `${hazards.length} demo hazards` : 'Bengaluru live preview'}
                </p>
                <p className="font-mono text-[10px] tabular-nums text-[var(--rs-text-muted)]">
                  {criticalCount > 0 ? `${criticalCount} critical · demo data` : 'OpenStreetMap vector'}
                </p>
              </div>
              <span className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--rs-navy)] px-3 text-[10px] font-semibold text-white">
                <Navigation className="h-2.5 w-2.5 text-[#F28C28]" />
                Ride
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
