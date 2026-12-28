export interface LatLng {
  lat: number;
  lng: number;
}

export interface Place {
  id: string;
  name: string;
  address: string;
  location: LatLng;
  kind?: string;
}

export interface RouteStep {
  instruction: string;
  distanceM: number;
  maneuver: string;
  location: LatLng;
}

export interface Route {
  id: string;
  geometry: LatLng[];
  distanceM: number;
  durationS: number;
  steps: RouteStep[];
}

export interface GeocodingProvider {
  search(
    query: string,
    opts?: {
      near?: LatLng;
      bbox?: [number, number, number, number];
      limit?: number;
      signal?: AbortSignal;
    },
  ): Promise<Place[]>;
  reverse(point: LatLng, opts?: { signal?: AbortSignal }): Promise<Place | null>;
}

export interface RoutingProvider {
  route(
    from: LatLng,
    to: LatLng,
    opts?: { alternatives?: boolean; signal?: AbortSignal },
  ): Promise<Route[]>;
}

/** Bengaluru metropolitan bounding box: [minLng, minLat, maxLng, maxLat] */
export const BENGALURU_BBOX: [number, number, number, number] = [77.35, 12.75, 77.85, 13.20];
export const BENGALURU_CENTER: LatLng = { lat: 12.9716, lng: 77.5946 };
