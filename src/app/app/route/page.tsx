'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowLeft, ArrowUpDown, Bookmark, CheckCircle2, Navigation, Search } from 'lucide-react';
import { toast } from 'sonner';
import { BENGALURU_CENTER, getGeocoder, getRouter, type Place } from '@/lib/geo';
import { rankRoutesByHazards, type ScoredRoute } from '@/lib/geo/routeHazards';
import { createClient } from '@/lib/supabase/client';
import type { MapHazard } from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full rs-skeleton" />,
});

export default function RoutePlannerPage() {
  const router = useRouter();
  const [fromQuery, setFromQuery] = useState('Indiranagar 100 Feet Road');
  const [toQuery, setToQuery] = useState('Koramangala Sony World');
  const [fromPlace, setFromPlace] = useState<Place>({
    id: 'indiranagar',
    name: 'Indiranagar 100 Feet Road',
    address: 'Indiranagar, Bengaluru',
    location: { lat: 12.9719, lng: 77.6412 },
  });
  const [toPlace, setToPlace] = useState<Place>({
    id: 'koramangala',
    name: 'Koramangala Sony World',
    address: 'Koramangala, Bengaluru',
    location: { lat: 12.9352, lng: 77.6245 },
  });
  const [fromSuggestions, setFromSuggestions] = useState<Place[]>([]);
  const [toSuggestions, setToSuggestions] = useState<Place[]>([]);
  const [routes, setRoutes] = useState<ScoredRoute[]>([]);
  const [hazards, setHazards] = useState<MapHazard[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const searchPlace = async (query: string, target: 'from' | 'to') => {
    if (query.trim().length < 2) {
      if (target === 'from') setFromSuggestions([]);
      else setToSuggestions([]);
      return;
    }
    try {
      const results = await getGeocoder().search(query, { near: BENGALURU_CENTER, limit: 5 });
      if (target === 'from') setFromSuggestions(results);
      else setToSuggestions(results);
    } catch {
      // Ignore transient error
    }
  };

  const swapEndpoints = () => {
    setFromPlace(toPlace);
    setToPlace(fromPlace);
    setFromQuery(toQuery);
    setToQuery(fromQuery);
  };

  const findRoutes = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const rawRoutes = await getRouter().route(fromPlace.location, toPlace.location, {
        alternatives: true,
      });
      const supabase = createClient();
      const { data: hzData } = await supabase.rpc('hazards_in_view', {
        min_lng: 77.45,
        min_lat: 12.82,
        max_lng: 77.8,
        max_lat: 13.15,
        p_include_resolved: false,
      });
      const activeHazards = (hzData as MapHazard[]) ?? [];
      setHazards(activeHazards);

      const ranked = rankRoutesByHazards(rawRoutes, activeHazards, 40);
      setRoutes(ranked);
      const smoother = ranked.find((r) => r.isSmoother) ?? ranked[0];
      setSelectedRouteId(smoother?.id ?? null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not fetch routes right now.');
    } finally {
      setLoading(false);
    }
  };

  const saveSelectedRoute = async (route: ScoredRoute) => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const coordsText = route.geometry.map((p) => `${p.lng} ${p.lat}`).join(', ');
    const { error } = await supabase.from('saved_routes').insert({
      user_id: user.id,
      name: `${fromPlace.name} to ${toPlace.name}`,
      origin_name: fromPlace.name,
      destination_name: toPlace.name,
      geometry: `SRID=4326;LINESTRING(${coordsText})`,
    });
    if (error) toast.error(error.message);
    else toast.success('Saved for commute alerts.');
  };

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null;

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {/* Full-bleed map */}
      <RoadMap
        center={{
          lat: (fromPlace.location.lat + toPlace.location.lat) / 2,
          lng: (fromPlace.location.lng + toPlace.location.lng) / 2,
        }}
        zoom={12.5}
        hazards={hazards}
        routes={routes.map((r) => ({
          ...r,
          selected: r.id === selectedRoute?.id,
          isSmoother: r.isSmoother,
        }))}
        className="h-full w-full"
      />

      {/* Floating translucent Apple Maps route composer */}
      <div className="absolute inset-x-3 top-0 pt-safe md:inset-x-auto md:left-4 md:top-4 md:pt-0 z-20 md:w-[376px]">
        <div className="rounded-3xl rs-material shadow-[var(--rs-shadow-float)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/app"
              className="rs-pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--rs-surface-muted)] text-[var(--rs-text)]"
              aria-label="Back to map"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="font-display text-lg font-bold tracking-tight flex-1">Directions</h1>
            <button
              type="button"
              onClick={swapEndpoints}
              aria-label="Swap origin and destination"
              className="rs-pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--rs-surface-muted)] text-[var(--rs-text)]"
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={findRoutes} className="space-y-2">
            <div className="relative">
              <label htmlFor="route-from" className="sr-only">Starting location</label>
              <input
                id="route-from"
                type="text"
                value={fromQuery}
                onChange={(e) => {
                  setFromQuery(e.target.value);
                  searchPlace(e.target.value, 'from');
                }}
                placeholder="From"
                className="min-h-11 w-full rounded-xl bg-[var(--rs-surface)]/90 border border-[var(--rs-border)] px-3.5 text-base md:text-sm focus:border-[var(--rs-orange)] focus:outline-none"
              />
              {fromSuggestions.length > 0 && (
                <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-2xl rs-material shadow-lg divide-y divide-[var(--rs-border)]">
                  {fromSuggestions.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setFromPlace(p);
                          setFromQuery(p.name);
                          setFromSuggestions([]);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-[var(--rs-surface-muted)]"
                      >
                        <span className="font-semibold block">{p.name}</span>
                        <span className="text-[var(--rs-text-muted)] line-clamp-1">{p.address}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="relative">
              <label htmlFor="route-to" className="sr-only">Destination</label>
              <input
                id="route-to"
                type="text"
                value={toQuery}
                onChange={(e) => {
                  setToQuery(e.target.value);
                  searchPlace(e.target.value, 'to');
                }}
                placeholder="To"
                className="min-h-11 w-full rounded-xl bg-[var(--rs-surface)]/90 border border-[var(--rs-border)] px-3.5 text-base md:text-sm focus:border-[var(--rs-orange)] focus:outline-none"
              />
              {toSuggestions.length > 0 && (
                <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-2xl rs-material shadow-lg divide-y divide-[var(--rs-border)]">
                  {toSuggestions.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setToPlace(p);
                          setToQuery(p.name);
                          setToSuggestions([]);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-[var(--rs-surface-muted)]"
                      >
                        <span className="font-semibold block">{p.name}</span>
                        <span className="text-[var(--rs-text-muted)] line-clamp-1">{p.address}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rs-pressable flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--rs-orange)] text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              <span>{loading ? 'Comparing routes…' : 'Compare routes'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Floating bottom route results tray */}
      {routes.length > 0 && (
        <div className="absolute inset-x-3 bottom-[max(env(safe-area-inset-bottom),12px)] md:inset-x-auto md:left-4 md:bottom-4 md:w-[376px] z-20 space-y-2">
          <div className="rounded-3xl rs-material shadow-[var(--rs-shadow-float)] p-3.5 space-y-2.5 max-h-[42dvh] overflow-y-auto">
            {routes.map((route, idx) => {
              const active = route.id === selectedRoute?.id;
              return (
                <div
                  key={route.id}
                  onClick={() => setSelectedRouteId(route.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedRouteId(route.id);
                  }}
                  className={`rs-pressable cursor-pointer rounded-2xl p-3.5 space-y-2 transition-colors ${
                    active ? 'bg-[var(--rs-surface)] shadow-sm' : 'hover:bg-[var(--rs-surface-muted)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">
                      Route {idx + 1} ·{' '}
                      <span className="font-mono text-xs font-medium text-[var(--rs-text-muted)]">
                        {(route.distanceM / 1000).toFixed(1)} km ·{' '}
                        {Math.max(1, Math.round(route.durationS / 60))} min
                      </span>
                    </span>
                    {route.isSmoother && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" /> Smoother
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--rs-text-muted)]">{route.summaryLabel}</p>

                  {active && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.sessionStorage.setItem('roadsense_active_route', JSON.stringify(route));
                          router.push('/app/ride');
                        }}
                        className="rs-pressable flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--rs-navy)] text-xs font-semibold text-white"
                      >
                        <Navigation className="h-3.5 w-3.5 text-[var(--rs-orange)]" />
                        Start ride
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          saveSelectedRoute(route);
                        }}
                        className="rs-pressable flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--rs-surface-muted)] text-xs font-semibold"
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        Save
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
