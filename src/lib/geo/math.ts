import type { LatLng } from '@/lib/geo/types';

const EARTH_RADIUS_M = 6_371_000;

export function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Great-circle distance in metres between two coordinates. */
export function haversineDistanceM(a: LatLng, b: LatLng): number {
  const phi1 = toRad(a.lat);
  const phi2 = toRad(b.lat);
  const dPhi = toRad(b.lat - a.lat);
  const dLambda = toRad(b.lng - a.lng);

  const sinDPhi = Math.sin(dPhi / 2);
  const sinDLambda = Math.sin(dLambda / 2);
  const h = sinDPhi * sinDPhi + Math.cos(phi1) * Math.cos(phi2) * sinDLambda * sinDLambda;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Compass bearing in degrees [0, 360) from point a to point b. */
export function bearingDeg(a: LatLng, b: LatLng): number {
  const phi1 = toRad(a.lat);
  const phi2 = toRad(b.lat);
  const dLambda = toRad(b.lng - a.lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Smallest angular difference between two headings in degrees [0, 180]. */
export function angleDiffDeg(a: number, b: number): number {
  const raw = Math.abs(a - b) % 360;
  return raw > 180 ? 360 - raw : raw;
}

/** Distance in metres from point p to segment [a, b] using local equirectangular projection. */
export function pointToSegmentDistanceM(p: LatLng, a: LatLng, b: LatLng): number {
  const cosLat = Math.cos(toRad((a.lat + b.lat + p.lat) / 3));
  const mPerDegLat = 111_320;
  const mPerDegLng = 111_320 * cosLat;

  const px = (p.lng - a.lng) * mPerDegLng;
  const py = (p.lat - a.lat) * mPerDegLat;
  const bx = (b.lng - a.lng) * mPerDegLng;
  const by = (b.lat - a.lat) * mPerDegLat;

  const lenSq = bx * bx + by * by;
  if (lenSq === 0) return Math.hypot(px, py);

  const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  return Math.hypot(px - t * bx, py - t * by);
}

/** Shortest distance from point p to polyline geometry, plus index & cumulative distance along route. */
export function distanceToPolylineM(
  p: LatLng,
  line: LatLng[],
): { distanceM: number; segmentIndex: number; alongM: number } {
  if (line.length === 0) {
    return { distanceM: Infinity, segmentIndex: 0, alongM: 0 };
  }
  if (line.length === 1) {
    return { distanceM: haversineDistanceM(p, line[0]!), segmentIndex: 0, alongM: 0 };
  }

  let minDistance = Infinity;
  let bestIndex = 0;
  let bestAlong = 0;
  let runningM = 0;

  for (let i = 0; i < line.length - 1; i += 1) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const d = pointToSegmentDistanceM(p, a, b);
    if (d < minDistance) {
      minDistance = d;
      bestIndex = i;
      bestAlong = runningM;
    }
    runningM += haversineDistanceM(a, b);
  }

  return { distanceM: minDistance, segmentIndex: bestIndex, alongM: bestAlong };
}
