'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Bookmark, CheckCircle2, Navigation, Search } from 'lucide-react';
import { toast } from 'sonner';
import { BENGALURU_CENTER, getGeocoder, getRouter, type Place } from '@/lib/geo';
import { rankRoutesByHazards, type ScoredRoute } from '@/lib/geo/routeHazards';
import { createClient } from '@/lib/supabase/client';
import type { MapHazard } from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[var(--rs-surface-muted)] animate-pulse" />,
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
      // Ignore transient search error
    }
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
    else toast.success('Route saved for commute hazard alerts.');
  };

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null;

  return (
    <div className="flex h-[calc(100dvh-72px)] md:h-dvh flex-col md:flex-row">
      {/* Left planner panel */}
      <aside className="w-full md:w-[390px] shrink-0 overflow-y-auto border-b md:border-b-0 md:border-r border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 sm:p-5 space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Hazard-aware directions</h1>
          <p className="text-xs text-[var(--rs-text-muted)]">
            Powered by free OpenStreetMap routing (OSRM). Suggestions are advisory only.
          </p>
        </div>

        <form onSubmit={findRoutes} className="space-y-3">
          <div className="relative">
            <label htmlFor="route-from" className="sr-only">
              Starting location
            </label>
            <input
              id="route-from"
              type="text"
              value={fromQuery}
              onChange={(e) => {
                setFromQuery(e.target.value);
                searchPlace(e.target.value, 'from');
              }}
              placeholder="From"
              className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 text-sm"
            />
            {fromSuggestions.length > 0 && (
              <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] shadow-lg divide-y divide-[var(--rs-border)]">
                {fromSuggestions.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setFromPlace(p);
                        setFromQuery(p.name);
                        setFromSuggestions([]);
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--rs-surface-muted)]"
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
            <label htmlFor="route-to" className="sr-only">
              Destination
            </label>
            <input
              id="route-to"
              type="text"
              value={toQuery}
              onChange={(e) => {
                setToQuery(e.target.value);
                searchPlace(e.target.value, 'to');
              }}
              placeholder="To"
              className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 text-sm"
            />
            {toSuggestions.length > 0 && (
              <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] shadow-lg divide-y divide-[var(--rs-border)]">
                {toSuggestions.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setToPlace(p);
                        setToQuery(p.name);
                        setToSuggestions([]);
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--rs-surface-muted)]"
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
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'Finding routes…' : 'Compare routes'}</span>
          </button>
        </form>

        <div className="space-y-3">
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
                className={`cursor-pointer rounded-2xl border p-4 space-y-2.5 transition-colors ${
                  active
                    ? 'border-[var(--rs-orange)] bg-[var(--rs-surface-muted)]/60'
                    : 'border-[var(--rs-border)] bg-[var(--rs-surface)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">Route {idx + 1}</span>
                  {route.isSmoother && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                      <CheckCircle2 className="h-3 w-3" /> Smoother route (suggestion)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[var(--rs-text-muted)]">
                  <span>{(route.distanceM / 1000).toFixed(1)} km</span>
                  <span>{Math.max(1, Math.round(route.durationS / 60))} min</span>
                </div>

                <p className="inline-flex rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface)] px-2.5 py-1 text-xs font-medium text-[var(--rs-text)]">
                  {route.summaryLabel}
                </p>

                {active && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.sessionStorage.setItem('roadsense_active_route', JSON.stringify(route));
                        router.push('/app/ride');
                      }}
                      className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--rs-navy)] text-xs font-semibold text-white"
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
                      className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--rs-border)] text-xs font-semibold"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Save route
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right map canvas */}
      <div className="flex-1 min-h-[280px]">
        <RoadMap
          center={{
            lat: (fromPlace.location.lat + toPlace.location.lat) / 2,
            lng: (fromPlace.location.lng + toPlace.location.lng) / 2,
          }}
          zoom={12}
          hazards={hazards}
          routes={routes.map((r) => ({
            ...r,
            selected: r.id === selectedRoute?.id,
            isSmoother: r.isSmoother,
          }))}
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
