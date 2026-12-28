import type { LatLng, Route, RouteStep, RoutingProvider } from '@/lib/geo/types';

interface OsrmStep {
  name?: string;
  distance: number;
  maneuver?: {
    type?: string;
    modifier?: string;
    location?: [number, number];
  };
}

interface OsrmLeg {
  steps?: OsrmStep[];
}

interface OsrmRoute {
  distance: number;
  duration: number;
  geometry?: { coordinates?: [number, number][] };
  legs?: OsrmLeg[];
}

function buildInstruction(step: OsrmStep): string {
  const type = step.maneuver?.type ?? 'continue';
  const modifier = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : '';
  const road = step.name ? ` onto ${step.name}` : '';
  if (type === 'depart') return `Start${road}`;
  if (type === 'arrive') return 'Arrive at destination';
  return `${type.charAt(0).toUpperCase()}${type.slice(1)}${modifier}${road}`;
}

/**
 * Free OSRM public demo routing adapter.
 * NOTE: router.project-osrm.org is rate-limited and intended for demos only.
 * Point OSRM_BASE_URL to a self-hosted instance or swap to Google Routes in production.
 */
export class OsrmRouter implements RoutingProvider {
  private readonly baseUrl: string;

  constructor(baseUrl = 'https://router.project-osrm.org') {
    this.baseUrl = baseUrl;
  }

  async route(
    from: LatLng,
    to: LatLng,
    opts?: { alternatives?: boolean; signal?: AbortSignal },
  ): Promise<Route[]> {
    const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
    const params = new URLSearchParams({
      alternatives: opts?.alternatives === false ? 'false' : 'true',
      steps: 'true',
      overview: 'full',
      geometries: 'geojson',
    });

    const res = await fetch(`${this.baseUrl}/route/v1/driving/${coords}?${params.toString()}`, {
      signal: opts?.signal,
    });
    if (!res.ok) {
      throw new Error(`OSRM routing failed (${res.status})`);
    }
    const json = (await res.json()) as { routes?: OsrmRoute[] };
    const routes = json.routes ?? [];

    return routes.map((r, idx) => {
      const geometry: LatLng[] = (r.geometry?.coordinates ?? []).map(([lng, lat]) => ({
        lat,
        lng,
      }));
      const steps: RouteStep[] = (r.legs ?? []).flatMap((leg) =>
        (leg.steps ?? []).map((step) => ({
          instruction: buildInstruction(step),
          distanceM: Math.round(step.distance),
          maneuver: [step.maneuver?.type, step.maneuver?.modifier].filter(Boolean).join('-'),
          location: {
            lat: step.maneuver?.location?.[1] ?? from.lat,
            lng: step.maneuver?.location?.[0] ?? from.lng,
          },
        })),
      );
      return {
        id: `osrm-route-${idx}`,
        geometry,
        distanceM: Math.round(r.distance),
        durationS: Math.round(r.duration),
        steps,
      };
    });
  }
}
