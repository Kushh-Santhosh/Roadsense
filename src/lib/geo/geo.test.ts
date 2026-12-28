import { describe, expect, it, vi } from 'vitest';
import {
  angleDiffDeg,
  bearingDeg,
  distanceToPolylineM,
  haversineDistanceM,
  pointToSegmentDistanceM,
} from '@/lib/geo/math';
import { PhotonGeocoder } from '@/lib/geo/providers/osm/photon';
import { OsrmRouter } from '@/lib/geo/providers/osm/osrm';

describe('lib/geo math', () => {
  it('computes haversine distance accurately for Bengaluru landmarks', () => {
    // Indiranagar 100ft Rd to Koramangala Sony World ~ 4.4 km
    const d = haversineDistanceM(
      { lat: 12.9719, lng: 77.6412 },
      { lat: 12.9352, lng: 77.6245 },
    );
    expect(d).toBeGreaterThan(4200);
    expect(d).toBeLessThan(4700);
  });

  it('computes bearing and wrap-around angle difference', () => {
    expect(Math.round(bearingDeg({ lat: 12.9, lng: 77.6 }, { lat: 13.0, lng: 77.6 }))).toBe(0);
    expect(Math.round(bearingDeg({ lat: 12.9, lng: 77.6 }, { lat: 12.9, lng: 77.7 }))).toBe(90);
    expect(angleDiffDeg(350, 10)).toBe(20);
    expect(angleDiffDeg(10, 350)).toBe(20);
    expect(angleDiffDeg(0, 180)).toBe(180);
  });

  it('computes perpendicular distance to segment and polyline', () => {
    const line = [
      { lat: 12.97, lng: 77.64 },
      { lat: 12.97, lng: 77.65 },
    ];
    const point = { lat: 12.97018, lng: 77.645 }; // ~20m north
    const segDist = pointToSegmentDistanceM(point, line[0]!, line[1]!);
    expect(segDist).toBeGreaterThan(15);
    expect(segDist).toBeLessThan(25);

    const res = distanceToPolylineM(point, line);
    expect(res.segmentIndex).toBe(0);
    expect(res.distanceM).toBeCloseTo(segDist, 1);
  });
});

describe('lib/geo OSM adapters', () => {
  it('parses Photon search results', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          features: [
            {
              geometry: { coordinates: [77.6245, 12.9352] },
              properties: { osm_id: 42, osm_type: 'N', name: 'Koramangala', city: 'Bengaluru' },
            },
          ],
        }),
      }),
    );

    const geocoder = new PhotonGeocoder();
    const results = await geocoder.search('Koramangala');
    expect(results).toHaveLength(1);
    expect(results[0]?.name).toBe('Koramangala');
    expect(results[0]?.location).toEqual({ lat: 12.9352, lng: 77.6245 });
    vi.unstubAllGlobals();
  });

  it('parses OSRM routes and maneuvers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          routes: [
            {
              distance: 5120,
              duration: 780,
              geometry: {
                coordinates: [
                  [77.64, 12.97],
                  [77.6245, 12.9352],
                ],
              },
              legs: [
                {
                  steps: [
                    {
                      name: '100 Feet Road',
                      distance: 1200,
                      maneuver: { type: 'depart', location: [77.64, 12.97] },
                    },
                  ],
                },
              ],
            },
          ],
        }),
      }),
    );

    const router = new OsrmRouter();
    const routes = await router.route({ lat: 12.97, lng: 77.64 }, { lat: 12.9352, lng: 77.6245 });
    expect(routes).toHaveLength(1);
    expect(routes[0]?.distanceM).toBe(5120);
    expect(routes[0]?.geometry[0]).toEqual({ lat: 12.97, lng: 77.64 });
    expect(routes[0]?.steps[0]?.instruction).toBe('Start onto 100 Feet Road');
    vi.unstubAllGlobals();
  });
});
