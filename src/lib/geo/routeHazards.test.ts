import { describe, expect, it } from 'vitest';
import { rankRoutesByHazards } from '@/lib/geo/routeHazards';
import type { Route } from '@/lib/geo';
import type { MapHazard } from '@/types/roadsense';

const mkHazard = (id: string, lat: number, lng: number, severity: 'critical' | 'high' | 'moderate'): MapHazard => ({
  id,
  category: 'pothole',
  severity,
  lat,
  lng,
  address: 'Test Rd',
  landmark: null,
  side_of_road: 'left',
  ward_id: null,
  ward_name: null,
  corporation_name: null,
  trust_status: 'COMMUNITY_CORROBORATED',
  primary_photo_path: null,
  first_reported_at: new Date().toISOString(),
  last_confirmed_at: new Date().toISOString(),
  reports_count: 2,
  still_there_count: 2,
  gone_count: 0,
  is_demo: true,
});

describe('rankRoutesByHazards', () => {
  it('picks the route with fewer critical/high hazards as smoother', () => {
    const r1: Route = {
      id: 'rough',
      distanceM: 5000,
      durationS: 600,
      steps: [],
      geometry: [
        { lat: 12.97, lng: 77.64 },
        { lat: 12.97, lng: 77.66 },
      ],
    };
    const r2: Route = {
      id: 'smooth',
      distanceM: 5400,
      durationS: 660,
      steps: [],
      geometry: [
        { lat: 12.98, lng: 77.64 },
        { lat: 12.98, lng: 77.66 },
      ],
    };

    const hazards = [
      mkHazard('h1', 12.97005, 77.65, 'critical'),
      mkHazard('h2', 12.97005, 77.655, 'high'),
    ];

    const ranked = rankRoutesByHazards([r1, r2], hazards, 30);
    expect(ranked[0]?.summaryLabel).toBe('2 hazards on route, 1 critical');
    expect(ranked[0]?.isSmoother).toBe(false);
    expect(ranked[1]?.isSmoother).toBe(true);
    expect(ranked[1]?.summaryLabel).toBe('No reported hazards on route');
  });
});
