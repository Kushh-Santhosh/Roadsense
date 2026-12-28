import type { GeocodingProvider, LatLng, Place, RoutingProvider } from '@/lib/geo/types';
import { PhotonGeocoder } from '@/lib/geo/providers/osm/photon';
import { NominatimGeocoder } from '@/lib/geo/providers/osm/nominatim';
import { OsrmRouter } from '@/lib/geo/providers/osm/osrm';
import { GoogleGeocoderStub, GoogleRouterStub } from '@/lib/geo/providers/google';

class FallbackGeocoder implements GeocodingProvider {
  private readonly primary = new PhotonGeocoder();
  private readonly fallback = new NominatimGeocoder();

  async search(
    query: string,
    opts?: {
      near?: LatLng;
      bbox?: [number, number, number, number];
      limit?: number;
      signal?: AbortSignal;
    },
  ): Promise<Place[]> {
    try {
      const results = await this.primary.search(query, opts);
      if (results.length > 0) return results;
    } catch {
      // Fall through to Nominatim
    }
    return this.fallback.search(query, opts);
  }

  async reverse(point: LatLng, opts?: { signal?: AbortSignal }): Promise<Place | null> {
    try {
      const result = await this.primary.reverse(point, opts);
      if (result) return result;
    } catch {
      // Fall through to Nominatim
    }
    return this.fallback.reverse(point, opts);
  }
}

export function getGeocoder(): GeocodingProvider {
  const provider = process.env.NEXT_PUBLIC_GEOCODER || 'photon';
  if (provider === 'google') return new GoogleGeocoderStub();
  if (provider === 'nominatim') return new NominatimGeocoder();
  return new FallbackGeocoder();
}

export function getRouter(): RoutingProvider {
  const provider = process.env.NEXT_PUBLIC_ROUTER || 'osrm';
  if (provider === 'google') return new GoogleRouterStub();
  return new OsrmRouter();
}

export * from '@/lib/geo/types';
export * from '@/lib/geo/math';
