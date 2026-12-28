'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Compass,
  Flag,
  Layers,
  LocateFixed,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Drawer } from 'vaul';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { BENGALURU_CENTER, getGeocoder, type LatLng, type Place } from '@/lib/geo';
import type { MapBounds } from '@/components/map/RoadMap';
import { HazardDetailPanel } from '@/components/map/HazardDetailPanel';
import type { MapHazard } from '@/types/roadsense';

const RoadMap = dynamic(
  () => import('@/components/map/RoadMap').then((m) => m.RoadMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[var(--rs-surface-muted)] text-sm text-[var(--rs-text-muted)]">
        Loading Bengaluru map…
      </div>
    ),
  },
);

export default function RiderMapPage() {
  const queryClient = useQueryClient();
  const [center, setCenter] = useState<LatLng>(BENGALURU_CENTER);
  const [bounds, setBounds] = useState<MapBounds>({
    minLng: 77.48,
    minLat: 12.86,
    maxLng: 77.78,
    maxLat: 13.12,
  });
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [selectedHazard, setSelectedHazard] = useState<MapHazard | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'high' | 'moderate'>('all');
  const [styleVariant, setStyleVariant] = useState<'auto' | 'light' | 'dark' | 'clean'>('auto');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);

  const { data: hazards = [] } = useQuery<MapHazard[]>({
    queryKey: ['hazards-in-view', bounds.minLng.toFixed(2), bounds.minLat.toFixed(2), bounds.maxLng.toFixed(2), bounds.maxLat.toFixed(2)],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('hazards_in_view', {
        min_lng: bounds.minLng,
        min_lat: bounds.minLat,
        max_lng: bounds.maxLng,
        max_lat: bounds.maxLat,
        p_include_resolved: false,
      });
      if (error) throw error;
      return (data as MapHazard[]) ?? [];
    },
  });

  // Realtime hazard updates
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel('public:hazards-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hazards' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['hazards-in-view'] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Debounced geocoder search
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const places = await getGeocoder().search(searchQuery, {
          near: userLocation ?? center,
          signal: controller.signal,
        });
        setSearchResults(places);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery, userLocation, center]);

  const filteredHazards =
    severityFilter === 'all' ? hazards : hazards.filter((h) => h.severity === severityFilter);

  const handleRecenter = useCallback(() => {
    if (!navigator.geolocation) {
      setCenter(BENGALURU_CENTER);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(next);
        setCenter(next);
      },
      () => {
        setCenter(BENGALURU_CENTER);
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }, []);

  return (
    <div className="relative h-[calc(100dvh-72px)] md:h-dvh w-full overflow-hidden">
      <RoadMap
        center={center}
        zoom={12}
        styleVariant={styleVariant}
        hazards={filteredHazards}
        selectedHazardId={selectedHazard?.id ?? null}
        userLocation={userLocation}
        onBoundsChange={(b) => setBounds(b)}
        onSelectHazard={(h) => setSelectedHazard(h)}
        onMapClick={() => setSelectedHazard(null)}
        className="h-full w-full"
      />

      {/* Floating top search bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3 sm:p-4">
        <div className="pointer-events-auto flex max-w-md flex-col gap-2">
          <div className="flex items-center gap-2 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)]/95 px-3 shadow-[var(--rs-shadow-float)] backdrop-blur-md">
            <Search className="h-4 w-4 shrink-0 text-[var(--rs-text-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                if (next.trim().length < 2) setSearchResults([]);
              }}
              placeholder="Search Bengaluru places"
              aria-label="Search Bengaluru places"
              className="min-h-12 min-w-0 flex-1 bg-transparent text-sm text-[var(--rs-text)] placeholder:text-[var(--rs-text-muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-1.5 text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              aria-label="Filter hazards"
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--rs-surface-muted)] text-[var(--rs-text)]"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          {searching && (
            <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 py-2 text-xs text-[var(--rs-text-muted)] shadow-sm">
              Searching…
            </div>
          )}

          {searchResults.length > 0 && (
            <ul className="max-h-64 overflow-y-auto rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] shadow-[var(--rs-shadow-float)] divide-y divide-[var(--rs-border)]">
              {searchResults.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setCenter(place.location);
                      setSearchQuery(place.name);
                      setSearchResults([]);
                    }}
                    className="flex w-full flex-col items-start px-4 py-2.5 text-left hover:bg-[var(--rs-surface-muted)]"
                  >
                    <span className="text-sm font-semibold text-[var(--rs-text)]">{place.name}</span>
                    <span className="line-clamp-1 text-xs text-[var(--rs-text-muted)]">
                      {place.address}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {showFilters && (
            <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-3.5 shadow-[var(--rs-shadow-float)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--rs-text)]">Severity filter</span>
                <span className="font-mono text-[11px] text-[var(--rs-text-muted)]">
                  {filteredHazards.length} shown
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'critical', 'high', 'moderate'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`min-h-9 rounded-full border px-3 text-xs font-semibold capitalize ${
                      severityFilter === sev
                        ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)] text-[#142536]'
                        : 'border-[var(--rs-border)] bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)]'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-[var(--rs-border)]">
                <Layers className="h-3.5 w-3.5 text-[var(--rs-text-muted)]" />
                {(['auto', 'light', 'dark', 'clean'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setStyleVariant(v)}
                    className={`rounded-lg px-2 py-1 text-xs font-medium capitalize ${
                      styleVariant === v
                        ? 'bg-[var(--rs-navy)] text-white'
                        : 'text-[var(--rs-text-muted)] hover:bg-[var(--rs-surface-muted)]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating right-side controls (lifted above OSM attribution) */}
      <div className="absolute right-3 bottom-10 z-20 flex flex-col items-end gap-2.5 sm:right-4">
        <Link
          href="/app/route"
          aria-label="Directions and smoother route"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-text)] shadow-[var(--rs-shadow-float)] hover:bg-[var(--rs-surface-muted)]"
        >
          <Compass className="h-5 w-5" />
        </Link>
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Center on my location"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-text)] shadow-[var(--rs-shadow-float)] hover:bg-[var(--rs-surface-muted)]"
        >
          <LocateFixed className="h-5 w-5" />
        </button>
        <Link
          href="/app/report"
          className="md:hidden inline-flex min-h-13 items-center gap-2 rounded-full bg-[var(--rs-orange)] px-5 text-sm font-bold text-[#142536] shadow-[var(--rs-shadow-float)] hover:bg-[var(--rs-orange-hover)]"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          <span>Report</span>
        </Link>
      </div>

      {/* Desktop / tablet left detail panel */}
      {selectedHazard && (
        <aside className="hidden md:block absolute left-4 bottom-4 top-20 z-20 w-[360px] max-w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 shadow-[var(--rs-shadow-float)]">
          <HazardDetailPanel
            hazard={selectedHazard}
            userLocation={userLocation}
            onClose={() => setSelectedHazard(null)}
            onUpdated={() => queryClient.invalidateQueries({ queryKey: ['hazards-in-view'] })}
          />
        </aside>
      )}

      {/* Phone Vaul draggable bottom sheet */}
      <div className="md:hidden">
        <Drawer.Root
          open={selectedHazard !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedHazard(null);
          }}
        >
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-40 bg-black/30" />
            <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-3xl border-t border-[var(--rs-border)] bg-[var(--rs-surface)] shadow-[var(--rs-shadow-sheet)]">
              <div className="mx-auto mt-3 mb-2 h-1.5 w-12 rounded-full bg-[var(--rs-border)]" />
              <Drawer.Title className="sr-only">Hazard details</Drawer.Title>
              <div className="overflow-y-auto px-5 pb-8 pt-2">
                {selectedHazard && (
                  <HazardDetailPanel
                    hazard={selectedHazard}
                    userLocation={userLocation}
                    onClose={() => setSelectedHazard(null)}
                    onUpdated={() =>
                      queryClient.invalidateQueries({ queryKey: ['hazards-in-view'] })
                    }
                  />
                )}
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
    </div>
  );
}
