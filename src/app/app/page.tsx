'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import {
  Bell,
  Compass,
  Flag,
  Layers,
  LocateFixed,
  Navigation,
  Search,
  User,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { BENGALURU_CENTER, getGeocoder, haversineDistanceM, type LatLng, type Place } from '@/lib/geo';
import type { MapBounds } from '@/components/map/RoadMap';
import { HazardDetailPanel } from '@/components/map/HazardDetailPanel';
import { CategoryGlyph } from '@/components/map/HazardPin';
import { SPRING_SHEET, SPRING_SNAPPY } from '@/components/ui/MotionPrimitives';
import {
  formatRelativeTime,
  HAZARD_CATEGORIES,
  SEVERITY_HEX,
  type MapHazard,
} from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full rs-skeleton" />,
});

type QuickFilter = 'all' | 'critical' | 'pothole' | 'waterlogged_road' | 'open_drain' | 'fresh';

const QUICK_FILTERS: Array<{ id: QuickFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'critical', label: 'Critical' },
  { id: 'pothole', label: 'Potholes' },
  { id: 'waterlogged_road', label: 'Waterlogged' },
  { id: 'open_drain', label: 'Open drain' },
  { id: 'fresh', label: 'Fresh' },
];

type SheetSnap = 'peek' | 'half' | 'full';
const SNAP_Y: Record<SheetSnap, string> = {
  peek: '78%',
  half: '42%',
  full: '0%',
};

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
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [showLayers, setShowLayers] = useState(false);
  const [styleVariant, setStyleVariant] = useState<'auto' | 'light' | 'dark' | 'clean'>('auto');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('peek');
  const dragControls = useDragControls();

  const { data: hazards = [] } = useQuery<MapHazard[]>({
    queryKey: [
      'hazards-in-view',
      bounds.minLng.toFixed(2),
      bounds.minLat.toFixed(2),
      bounds.maxLng.toFixed(2),
      bounds.maxLat.toFixed(2),
    ],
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

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel('public:hazards-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hazards' }, () => {
        queryClient.invalidateQueries({ queryKey: ['hazards-in-view'] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) return;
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
    }, 320);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery, userLocation, center]);

  const filteredHazards = useMemo(() => {
    const twoHoursMs = 2 * 60 * 60 * 1000;
    const now = new Date().getTime();
    return hazards.filter((h) => {
      if (quickFilter === 'critical') return h.severity === 'critical';
      if (quickFilter === 'pothole') return h.category === 'pothole';
      if (quickFilter === 'waterlogged_road') return h.category === 'waterlogged_road';
      if (quickFilter === 'open_drain') return h.category === 'open_drain';
      if (quickFilter === 'fresh') return now - new Date(h.last_confirmed_at).getTime() < twoHoursMs;
      return true;
    });
  }, [hazards, quickFilter]);

  const criticalCount = filteredHazards.filter((h) => h.severity === 'critical').length;

  const sortedNearby = useMemo(() => {
    const origin = userLocation ?? center;
    return filteredHazards
      .slice()
      .sort(
        (a, b) =>
          haversineDistanceM(origin, { lat: a.lat, lng: a.lng }) -
          haversineDistanceM(origin, { lat: b.lat, lng: b.lng }),
      )
      .slice(0, 12);
  }, [filteredHazards, userLocation, center]);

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
      () => setCenter(BENGALURU_CENTER),
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }, []);

  const openHazard = (h: MapHazard) => {
    setSelectedHazard(h);
    setCenter({ lat: h.lat, lng: h.lng });
    setSheetSnap('half');
  };

  const renderNearbyList = () => (
    <div className="space-y-1">
      {sortedNearby.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--rs-text-muted)]">
          No hazards match this filter in view.
        </p>
      ) : (
        sortedNearby.map((h) => {
          const distM = Math.round(
            haversineDistanceM(userLocation ?? center, { lat: h.lat, lng: h.lng }),
          );
          const color = SEVERITY_HEX[h.severity];
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => openHazard(h)}
              className="rs-pressable flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left hover:bg-[var(--rs-surface-muted)]/80"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: color }}
              >
                <svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
                  <CategoryGlyph category={h.category} />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[var(--rs-text)]">
                  {HAZARD_CATEGORIES[h.category]?.label ?? h.category}
                </span>
                <span className="block truncate text-xs text-[var(--rs-text-muted)]">
                  {h.landmark || h.address}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-mono text-xs font-semibold tabular-nums text-[var(--rs-text)]">
                  {distM < 1000 ? `${distM} m` : `${(distM / 1000).toFixed(1)} km`}
                </span>
                <span className="block font-mono text-[10px] text-[var(--rs-text-muted)]">
                  {formatRelativeTime(h.last_confirmed_at)}
                </span>
              </span>
            </button>
          );
        })
      )}
    </div>
  );

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {/* Full-bleed edge-to-edge vector map */}
      <RoadMap
        center={center}
        zoom={12.4}
        styleVariant={styleVariant}
        hazards={filteredHazards}
        selectedHazardId={selectedHazard?.id ?? null}
        userLocation={userLocation}
        onBoundsChange={(b) => setBounds(b)}
        onSelectHazard={openHazard}
        onMapClick={() => {
          setSelectedHazard(null);
          setShowLayers(false);
        }}
        className="h-full w-full"
      />

      {/* PHONE floating top search pill + alerts & profile buttons + scrollable quick filter chips */}
      <div className="md:hidden pointer-events-none absolute inset-x-0 top-0 z-20 pt-safe px-3 space-y-2">
        <div className="pointer-events-auto relative">
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full rs-material px-3.5 shadow-[var(--rs-shadow-pill)]">
              <Search className="h-4 w-4 shrink-0 text-[var(--rs-text-muted)]" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const next = e.target.value;
                  setSearchQuery(next);
                  if (next.trim().length < 2) setSearchResults([]);
                }}
                placeholder="Search Bengaluru"
                aria-label="Search Bengaluru places"
                className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-[var(--rs-text)] placeholder:text-[var(--rs-text-muted)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                  className="rs-pressable p-1.5 text-[var(--rs-text-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Link
              href="/app/alerts"
              aria-label="Alerts and notices"
              className="rs-pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-full rs-material text-[var(--rs-text)] shadow-[var(--rs-shadow-pill)]"
            >
              <Bell className="h-[18px] w-[18px]" />
            </Link>
            <Link
              href="/app/me"
              aria-label="Rider profile and settings"
              className="rs-pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-full rs-material text-[var(--rs-text)] shadow-[var(--rs-shadow-pill)]"
            >
              <User className="h-[18px] w-[18px]" />
            </Link>
          </div>

          {(searching || searchResults.length > 0) && (
            <div className="mt-1.5 overflow-hidden rounded-2xl rs-material shadow-[var(--rs-shadow-float)]">
              {searching && (
                <p className="px-4 py-3 text-xs text-[var(--rs-text-muted)]">Searching…</p>
              )}
              <ul className="max-h-56 overflow-y-auto divide-y divide-[var(--rs-border)]">
                {searchResults.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCenter(p.location);
                        setSearchQuery(p.name);
                        setSearchResults([]);
                      }}
                      className="flex w-full flex-col items-start px-4 py-3 text-left"
                    >
                      <span className="text-sm font-semibold text-[var(--rs-text)]">{p.name}</span>
                      <span className="line-clamp-1 text-xs text-[var(--rs-text-muted)]">
                        {p.address}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Scrollable Apple Maps-style category chips */}
        <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {QUICK_FILTERS.map((f) => {
            const active = quickFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuickFilter(f.id)}
                className={`rs-pressable relative shrink-0 min-h-9 rounded-full px-3.5 text-xs font-semibold shadow-[var(--rs-shadow-pill)] ${
                  active
                    ? 'bg-[var(--rs-navy)] text-white dark:bg-[#F8FAFC] dark:text-[#111D2B]'
                    : 'rs-material text-[var(--rs-text)]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* DESKTOP / TABLET floating Apple Maps frosted left panel */}
      <aside className="hidden md:flex absolute left-4 top-4 bottom-4 z-20 w-[372px] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-3xl rs-material shadow-[var(--rs-shadow-float)]">
        <div className="p-4 space-y-3 border-b border-[var(--rs-border)]">
          <div className="flex items-center gap-2 rounded-full bg-[var(--rs-surface)]/90 px-3.5 border border-[var(--rs-border)]">
            <Search className="h-4 w-4 shrink-0 text-[var(--rs-text-muted)]" />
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
              className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-[var(--rs-text)] placeholder:text-[var(--rs-text-muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-1 text-[var(--rs-text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_FILTERS.map((f) => {
              const active = quickFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setQuickFilter(f.id)}
                  className={`rs-pressable relative shrink-0 min-h-8 rounded-full px-3 text-xs font-semibold ${
                    active
                      ? 'bg-[var(--rs-navy)] text-white dark:bg-[#F8FAFC] dark:text-[#111D2B]'
                      : 'bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-map-filter-pill"
                      transition={SPRING_SNAPPY}
                      className="sr-only"
                    />
                  )}
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {searchResults.length > 0 ? (
            <ul className="divide-y divide-[var(--rs-border)]">
              {searchResults.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setCenter(p.location);
                      setSearchQuery(p.name);
                      setSearchResults([]);
                    }}
                    className="flex w-full flex-col items-start py-2.5 text-left hover:bg-[var(--rs-surface-muted)]/60 rounded-xl px-2"
                  >
                    <span className="text-sm font-semibold">{p.name}</span>
                    <span className="line-clamp-1 text-xs text-[var(--rs-text-muted)]">{p.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <AnimatePresence mode="wait">
              {selectedHazard ? (
                <motion.div
                  key={selectedHazard.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                >
                  <HazardDetailPanel
                    hazard={selectedHazard}
                    userLocation={userLocation}
                    onClose={() => setSelectedHazard(null)}
                    onUpdated={() => queryClient.invalidateQueries({ queryKey: ['hazards-in-view'] })}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-3"
                >
                  <div className="flex items-baseline justify-between">
                    <h1 className="font-display text-lg font-bold tracking-tight">Nearby hazards</h1>
                    <span className="font-mono text-xs tabular-nums text-[var(--rs-text-muted)]">
                      {filteredHazards.length} in view · {criticalCount} critical
                    </span>
                  </div>
                  {renderNearbyList()}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </aside>

      {/* Right-side floating thumb-reach controls (above phone peek sheet) */}
      <div className="absolute right-3 bottom-[22dvh] md:bottom-10 z-20 flex flex-col items-end gap-2.5 sm:right-4">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowLayers((v) => !v)}
            aria-label="Map style layers"
            className="rs-pressable flex h-11 w-11 items-center justify-center rounded-full rs-material text-[var(--rs-text)] shadow-[var(--rs-shadow-pill)]"
          >
            <Layers className="h-[18px] w-[18px]" />
          </button>
          {showLayers && (
            <div className="absolute right-13 top-0 flex items-center gap-1 rounded-full rs-material p-1 shadow-[var(--rs-shadow-float)]">
              {(['auto', 'light', 'dark', 'clean'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setStyleVariant(v);
                    setShowLayers(false);
                  }}
                  className={`rs-pressable rounded-full px-2.5 py-1.5 text-xs font-semibold capitalize ${
                    styleVariant === v
                      ? 'bg-[var(--rs-navy)] text-white dark:bg-white dark:text-[#111D2B]'
                      : 'text-[var(--rs-text-muted)]'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        <Link
          href="/app/route"
          aria-label="Directions and smoother route"
          className="rs-pressable flex h-11 w-11 items-center justify-center rounded-full rs-material text-[var(--rs-text)] shadow-[var(--rs-shadow-pill)]"
        >
          <Compass className="h-[18px] w-[18px]" />
        </Link>

        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Center on my location"
          className="rs-pressable flex h-11 w-11 items-center justify-center rounded-full rs-material text-[var(--rs-text)] shadow-[var(--rs-shadow-pill)]"
        >
          <LocateFixed className="h-[18px] w-[18px]" />
        </button>

        <Link
          href="/app/report"
          aria-label="Report road hazard"
          className="rs-pressable inline-flex h-13 items-center gap-2 rounded-full bg-[var(--rs-orange)] px-5 text-sm font-bold text-[#142536] shadow-[0_10px_24px_-6px_rgba(20,37,54,0.45)] hover:bg-[var(--rs-orange-hover)]"
        >
          <Flag className="h-4 w-4" strokeWidth={2.3} />
          <span>Report</span>
        </Link>
      </div>

      {/* PHONE 3-snap-point Apple Maps draggable bottom sheet (non-modal, GPU-composited, zero aria-hidden hijack) */}
      <motion.section
        aria-label="Road hazards near you"
        drag="y"
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.18}
        initial={false}
        animate={{ y: SNAP_Y[sheetSnap] }}
        transition={SPRING_SHEET}
        onDragEnd={(_, info) => {
          if (info.velocity.y < -320 || info.offset.y < -60) {
            setSheetSnap((prev) => (prev === 'peek' ? 'half' : 'full'));
          } else if (info.velocity.y > 320 || info.offset.y > 60) {
            setSheetSnap((prev) => (prev === 'full' ? 'half' : 'peek'));
          }
        }}
        className="md:hidden fixed inset-x-0 bottom-0 z-30 flex h-[88dvh] flex-col rounded-t-[28px] rs-material shadow-[var(--rs-shadow-sheet)]"
      >
        {/* Drag grabber + peek header (touch-none so dragging tracks finger 1:1) */}
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="touch-none cursor-grab active:cursor-grabbing shrink-0"
        >
          <div className="flex justify-center pt-2.5 pb-1">
            <button
              type="button"
              aria-label="Resize hazards sheet"
              onClick={() =>
                setSheetSnap((prev) =>
                  prev === 'peek' ? 'half' : prev === 'half' ? 'full' : 'peek',
                )
              }
              className="flex h-5 w-14 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[var(--rs-orange)]"
            >
              <span className="h-1.5 w-10 rounded-full bg-[var(--rs-text-muted)]/40" />
            </button>
          </div>

          {!selectedHazard && (
            <div className="flex items-center justify-between gap-3 px-5 pb-3 border-b border-[var(--rs-border)]">
              <div>
                <p className="font-display text-lg font-bold leading-tight">
                  {filteredHazards.length} in view
                </p>
                <p className="font-mono text-xs tabular-nums text-[var(--rs-text-muted)]">
                  {criticalCount} critical nearby
                </p>
              </div>
              <Link
                href="/app/ride"
                onPointerDown={(e) => e.stopPropagation()}
                className="rs-pressable inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--rs-navy)] px-4 text-xs font-semibold text-white dark:bg-[#F8FAFC] dark:text-[#111D2B]"
              >
                <Navigation className="h-3.5 w-3.5 text-[var(--rs-orange)]" />
                <span>Ride</span>
              </Link>
            </div>
          )}
        </div>

        {/* Scrollable content visible at half & full snap */}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-safe">
          {selectedHazard ? (
            <HazardDetailPanel
              hazard={selectedHazard}
              userLocation={userLocation}
              onClose={() => {
                setSelectedHazard(null);
                setSheetSnap('peek');
              }}
              onUpdated={() =>
                queryClient.invalidateQueries({ queryKey: ['hazards-in-view'] })
              }
            />
          ) : (
            renderNearbyList()
          )}
        </div>
      </motion.section>
    </div>
  );
}
