import type { GeocodingProvider, LatLng, Place, Route, RoutingProvider } from '@/lib/geo/types';

/**
 * Google Maps Platform stub provider.
 * Not active today — RoadSense uses free OpenStreetMap providers by default.
 * See README.md in this folder for how to activate Google Maps later.
 */
export class GoogleGeocoderStub implements GeocodingProvider {
  async search(): Promise<Place[]> {
    throw new Error('Google geocoding provider is not configured. Keep NEXT_PUBLIC_GEOCODER=photon.');
  }

  async reverse(_point: LatLng): Promise<Place | null> {
    void _point;
    throw new Error('Google reverse geocoding provider is not configured.');
  }
}

export class GoogleRouterStub implements RoutingProvider {
  async route(): Promise<Route[]> {
    throw new Error('Google routing provider is not configured. Keep NEXT_PUBLIC_ROUTER=osrm.');
  }
}
