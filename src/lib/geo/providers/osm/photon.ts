import { BENGALURU_BBOX, type GeocodingProvider, type LatLng, type Place } from '@/lib/geo/types';

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    district?: string;
    city?: string;
    state?: string;
    postcode?: string;
    osm_value?: string;
  };
}

function formatPhotonPlace(f: PhotonFeature, idx: number): Place | null {
  const coords = f.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  const p = f.properties ?? {};
  const name = p.name || p.street || p.district || 'Bengaluru location';
  const parts = [p.street, p.district, p.city || 'Bengaluru', p.postcode].filter(
    (s): s is string => Boolean(s && s !== name),
  );
  return {
    id: `photon-${p.osm_type ?? 'n'}-${p.osm_id ?? idx}`,
    name,
    address: parts.join(', ') || 'Bengaluru, Karnataka',
    location: { lat, lng },
    kind: p.osm_value,
  };
}

export class PhotonGeocoder implements GeocodingProvider {
  private readonly baseUrl: string;

  constructor(baseUrl = 'https://photon.komoot.io') {
    this.baseUrl = baseUrl;
  }

  async search(
    query: string,
    opts?: {
      near?: LatLng;
      bbox?: [number, number, number, number];
      limit?: number;
      signal?: AbortSignal;
    },
  ): Promise<Place[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const bbox = opts?.bbox ?? BENGALURU_BBOX;
    const params = new URLSearchParams({
      q: trimmed,
      limit: String(opts?.limit ?? 6),
      bbox: bbox.join(','),
      lang: 'en',
    });
    if (opts?.near) {
      params.set('lat', String(opts.near.lat));
      params.set('lon', String(opts.near.lng));
    }

    const res = await fetch(`${this.baseUrl}/api/?${params.toString()}`, {
      signal: opts?.signal,
    });
    if (!res.ok) {
      throw new Error(`Photon geocoder failed (${res.status})`);
    }
    const data = (await res.json()) as { features?: PhotonFeature[] };
    return (data.features ?? [])
      .map((f, i) => formatPhotonPlace(f, i))
      .filter((p): p is Place => p !== null);
  }

  async reverse(point: LatLng, opts?: { signal?: AbortSignal }): Promise<Place | null> {
    const params = new URLSearchParams({
      lat: String(point.lat),
      lon: String(point.lng),
      lang: 'en',
    });
    const res = await fetch(`${this.baseUrl}/reverse?${params.toString()}`, {
      signal: opts?.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const first = data.features?.[0];
    return first ? formatPhotonPlace(first, 0) : null;
  }
}
