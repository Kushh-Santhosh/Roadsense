'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { Flame, Layers } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BENGALURU_CENTER } from '@/lib/geo';
import type { MapHazard } from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[var(--rs-surface-muted)] animate-pulse" />,
});

export default function GovMapPage() {
  const [heatmap, setHeatmap] = useState(false);

  const { data: hazards = [] } = useQuery<MapHazard[]>({
    queryKey: ['gov-map-hazards'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase.rpc('hazards_in_view', {
        min_lng: 77.35,
        min_lat: 12.75,
        max_lng: 77.85,
        max_lat: 13.2,
        p_include_resolved: false,
      });
      return (data as MapHazard[]) ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Jurisdiction Map</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--rs-text-muted)]">
            Active hazards and hotspot heatmap view (demo boundaries approximate).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHeatmap((v) => !v)}
          className={`rs-pressable inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${
            heatmap
              ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)] text-[#142536]'
              : 'border-[var(--rs-border)] bg-[var(--rs-surface)] hover:bg-[var(--rs-surface-muted)]'
          }`}
        >
          {heatmap ? <Flame className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
          <span>{heatmap ? 'Heatmap: ON' : 'Show heatmap'}</span>
        </button>
      </div>

      <div className="h-[calc(100dvh-210px)] min-h-[420px] overflow-hidden rounded-2xl border border-[var(--rs-border)]">
        <RoadMap
          center={BENGALURU_CENTER}
          zoom={12}
          hazards={hazards}
          heatmapMode={heatmap}
          showNavControls
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
