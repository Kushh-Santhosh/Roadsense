import { distanceToPolylineM, type Route } from '@/lib/geo';
import type { MapHazard } from '@/types/roadsense';

export interface RouteHazardMatch {
  hazard: MapHazard;
  distanceFromRouteM: number;
  alongRouteM: number;
}

export interface ScoredRoute extends Route {
  hazardsOnRoute: RouteHazardMatch[];
  criticalCount: number;
  highCount: number;
  moderateCount: number;
  isSmoother: boolean;
  summaryLabel: string;
}

export function matchHazardsOnRoute(
  route: Route,
  hazards: MapHazard[],
  bufferM = 30,
): RouteHazardMatch[] {
  const active = hazards.filter((h) => h.trust_status !== 'CONFIRMED_RESOLVED');
  const matches: RouteHazardMatch[] = [];

  for (const h of active) {
    const res = distanceToPolylineM({ lat: h.lat, lng: h.lng }, route.geometry);
    if (res.distanceM <= bufferM) {
      matches.push({
        hazard: h,
        distanceFromRouteM: Math.round(res.distanceM),
        alongRouteM: Math.round(res.alongM),
      });
    }
  }

  matches.sort((a, b) => a.alongRouteM - b.alongRouteM);
  return matches;
}

export function rankRoutesByHazards(
  routes: Route[],
  hazards: MapHazard[],
  bufferM = 30,
): ScoredRoute[] {
  const scored: ScoredRoute[] = routes.map((route) => {
    const hazardsOnRoute = matchHazardsOnRoute(route, hazards, bufferM);
    const criticalCount = hazardsOnRoute.filter((m) => m.hazard.severity === 'critical').length;
    const highCount = hazardsOnRoute.filter((m) => m.hazard.severity === 'high').length;
    const moderateCount = hazardsOnRoute.filter((m) => m.hazard.severity === 'moderate').length;

    const total = hazardsOnRoute.length;
    const summaryLabel =
      total === 0
        ? 'No reported hazards on route'
        : `${total} ${total === 1 ? 'hazard' : 'hazards'} on route${
            criticalCount > 0 ? `, ${criticalCount} critical` : ''
          }`;

    return {
      ...route,
      hazardsOnRoute,
      criticalCount,
      highCount,
      moderateCount,
      isSmoother: false,
      summaryLabel,
    };
  });

  if (scored.length > 0) {
    let bestIdx = 0;
    let bestPenalty = Infinity;
    scored.forEach((s, idx) => {
      const penalty = s.criticalCount * 10 + s.highCount * 3 + s.moderateCount;
      if (penalty < bestPenalty) {
        bestPenalty = penalty;
        bestIdx = idx;
      }
    });
    if (scored[bestIdx]) {
      scored[bestIdx]!.isSmoother = true;
    }
  }

  return scored;
}
