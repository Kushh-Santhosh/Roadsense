import { BENGALURU_BBOX, type GeocodingProvider, type LatLng, type Place } from '@/lib/geo/types';

interface NominatimItem {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
}

export class NominatimGeocoder implements GeocodingProvider {
  private lastCallMs = 0;
  private readonly baseUrl: string;

  constructor(baseUrl = 'https://nominatim.openstreetmap.org') {
    this.baseUrl = baseUrl;
  }

  private async throttle() {
    const elapsed = Date.now() - this.lastCallMs;
    if (elapsed < 1050) {
      await new Promise((r) => setTimeout(r, 1050 - elapsed));
    }
    this.lastCallMs = Date.now();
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
    await this.throttle();

    const bbox = opts?.bbox ?? BENGALURU_BBOX;
    const params = new URLSearchParams({
      q: trimmed,
      format: 'jsonv2',
      limit: String(opts?.limit ?? 6),
      viewbox: `${bbox[0]},${bbox[3]},${bbox[2]},${bbox[1]}`,
      bounded: '0',
    });

    const res = await fetch(`${this.baseUrl}/search?${params.toString()}`, {
      signal: opts?.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const items = (await res.json()) as NominatimItem[];
    return items.map((item) => ({
      id: `nominatim-${item.place_id}`,
      name: item.name || item.display_name.split(',')[0] || 'Bengaluru location',
      address: item.display_name,
      location: { lat: Number(item.lat), lng: Number(item.lon) },
      kind: item.type,
    }));
  }

  async reverse(point: LatLng, opts?: { signal?: AbortSignal }): Promise<Place | null> {
    await this.throttle();
    const params = new URLSearchParams({
      lat: String(point.lat),
      lon: String(point.lng),
      format: 'jsonv2',
    });
    const res = await fetch(`${this.baseUrl}/reverse?${params.toString()}`, {
      signal: opts?.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const item = (await res.json()) as NominatimItem;
    if (!item?.lat || !item?.lon) return null;
    return {
      id: `nominatim-${item.place_id}`,
      name: item.name || item.display_name.split(',')[0] || 'Bengaluru location',
      address: item.display_name,
      location: { lat: Number(item.lat), lng: Number(item.lon) },
      kind: item.type,
    };
  }
}
