# Google Maps Provider (Future Upgrade Stub)

RoadSense currently runs 100% on free OpenStreetMap-based services (`MapLibre GL JS` + `OpenFreeMap` + `Photon/Nominatim` + `OSRM`) with zero paid API keys.

If the team later receives Google Maps Platform credits and wants to swap in Google services without changing any application screen:

1. **Basemap (`components/map/RoadMap.tsx`):** Install `@vis.gl/react-google-maps` and switch rendering when `NEXT_PUBLIC_MAP_PROVIDER=google`.
2. **Search / Geocoding (`index.ts`):** Implement `GeocodingProvider` using Google Places API (New) and Geocoding API behind `NEXT_PUBLIC_GEOCODER=google`.
3. **Routing (`index.ts`):** Implement `RoutingProvider` using Google Routes API (`computeRoutes` with `computeAlternativeRoutes: true`) behind `NEXT_PUBLIC_ROUTER=google`.
4. Keep hazard matching (`lib/geo/math.ts` & `lib/warning-engine/`) provider-independent — it operates solely on plain `{ lat, lng }` coordinates.
