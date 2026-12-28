'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Map, {
  AttributionControl,
  Layer,
  Marker,
  NavigationControl,
  Source,
  type MapRef,
} from 'react-map-gl/maplibre';
import { useTheme } from 'next-themes';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  BENGALURU_CENTER,
  type LatLng,
  type Route as GeoRoute,
} from '@/lib/geo/types';
import {
  OPENFREEMAP_LIGHT_STYLE,
  OPENFREEMAP_POSITRON_STYLE,
  ROADSENSE_DARK_STYLE,
} from '@/components/map/mapStyles';
import { ClusterPin, HazardPin } from '@/components/map/HazardPin';
import { HAZARD_CATEGORIES, type HazardSeverity, type MapHazard } from '@/types/roadsense';

export interface MapBounds {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface RoadMapProps {
  center?: LatLng;
  zoom?: number;
  bearing?: number;
  pitch?: number;
  styleVariant?: 'auto' | 'light' | 'dark' | 'clean';
  hazards?: MapHazard[];
  selectedHazardId?: string | null;
  routes?: Array<GeoRoute & { selected?: boolean; isSmoother?: boolean }>;
  userLocation?: (LatLng & { heading?: number | null; accuracy?: number | null }) | null;
  wardPolygonsGeoJson?: GeoJSON.FeatureCollection | null;
  heatmapMode?: boolean;
  draggablePin?: LatLng | null;
  onDragPin?: (pos: LatLng) => void;
  onSelectHazard?: (hazard: MapHazard) => void;
  onBoundsChange?: (bounds: MapBounds, zoom: number) => void;
  onMapClick?: (pos: LatLng) => void;
  interactive?: boolean;
  showNavControls?: boolean;
  className?: string;
}

const SEVERITY_RANK: Record<HazardSeverity, number> = {
  moderate: 1,
  high: 2,
  critical: 3,
};

/**
 * Single map provider wrapper for RoadSense.
 * Screens never import MapLibre directly — swap providers here (e.g. Google Maps later).
 */
export function RoadMap({
  center = BENGALURU_CENTER,
  zoom = 12,
  bearing = 0,
  pitch = 0,
  styleVariant = 'auto',
  hazards = [],
  selectedHazardId = null,
  routes = [],
  userLocation = null,
  wardPolygonsGeoJson = null,
  heatmapMode = false,
  draggablePin = null,
  onDragPin,
  onSelectHazard,
  onBoundsChange,
  onMapClick,
  interactive = true,
  showNavControls = false,
  className = 'h-full w-full',
}: RoadMapProps) {
  const { resolvedTheme } = useTheme();
  const mapRef = useRef<MapRef | null>(null);
  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [nowMs] = useState(() => Date.now());

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    if (bearing !== 0 || pitch !== 0) {
      map.easeTo({
        center: [center.lng, center.lat],
        bearing,
        pitch,
        duration: 450,
      });
    }
  }, [center.lat, center.lng, bearing, pitch]);

  const mapStyle = useMemo(() => {
    if (styleVariant === 'clean') return OPENFREEMAP_POSITRON_STYLE;
    if (styleVariant === 'light') return OPENFREEMAP_LIGHT_STYLE;
    if (styleVariant === 'dark') return ROADSENSE_DARK_STYLE;
    return resolvedTheme === 'dark' ? ROADSENSE_DARK_STYLE : OPENFREEMAP_LIGHT_STYLE;
  }, [styleVariant, resolvedTheme]);

  // Lightweight grid clustering when zoomed out (< 13.5)
  const renderItems = useMemo(() => {
    if (heatmapMode) return [];
    if (currentZoom >= 13.2 || hazards.length <= 15) {
      return hazards.map((h) => ({ type: 'single' as const, hazard: h }));
    }

    const cellDeg = currentZoom < 11 ? 0.045 : currentZoom < 12.2 ? 0.024 : 0.014;
    const buckets = new globalThis.Map<string, MapHazard[]>();
    for (const h of hazards) {
      const key = `${Math.floor(h.lat / cellDeg)}:${Math.floor(h.lng / cellDeg)}`;
      const list = buckets.get(key) ?? [];
      list.push(h);
      buckets.set(key, list);
    }

    const output: Array<
      | { type: 'single'; hazard: MapHazard }
      | {
          type: 'cluster';
          key: string;
          lat: number;
          lng: number;
          count: number;
          worstSeverity: HazardSeverity;
        }
    > = [];

    buckets.forEach((items, key) => {
      if (items.length === 1) {
        output.push({ type: 'single', hazard: items[0]! });
      } else {
        const lat = items.reduce((s, x) => s + x.lat, 0) / items.length;
        const lng = items.reduce((s, x) => s + x.lng, 0) / items.length;
        const worst = items.reduce<HazardSeverity>(
          (w, x) => (SEVERITY_RANK[x.severity] > SEVERITY_RANK[w] ? x.severity : w),
          'moderate',
        );
        output.push({ type: 'cluster', key, lat, lng, count: items.length, worstSeverity: worst });
      }
    });

    return output;
  }, [hazards, currentZoom, heatmapMode]);

  const heatmapGeoJson = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: hazards.map((h) => ({
        type: 'Feature',
        properties: { weight: SEVERITY_RANK[h.severity] },
        geometry: { type: 'Point', coordinates: [h.lng, h.lat] },
      })),
    }),
    [hazards],
  );

  const routesGeoJson = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: routes.map((r) => ({
        type: 'Feature',
        properties: {
          id: r.id,
          selected: r.selected ? 1 : 0,
          isSmoother: r.isSmoother ? 1 : 0,
        },
        geometry: {
          type: 'LineString',
          coordinates: r.geometry.map((p) => [p.lng, p.lat]),
        },
      })),
    }),
    [routes],
  );

  const emitBounds = () => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const z = map.getZoom();
    setCurrentZoom(z);
    if (onBoundsChange) {
      const b = map.getBounds();
      onBoundsChange(
        {
          minLng: b.getWest(),
          minLat: b.getSouth(),
          maxLng: b.getEast(),
          maxLat: b.getNorth(),
        },
        z,
      );
    }
  };

  return (
    <div className={className} data-testid="road-map-container">
      <Map
        ref={mapRef}
        initialViewState={{
          latitude: center.lat,
          longitude: center.lng,
          zoom,
          bearing,
          pitch,
        }}
        mapStyle={mapStyle as never}
        interactive={interactive}
        attributionControl={false}
        onLoad={emitBounds}
        onMoveEnd={emitBounds}
        onClick={(e) => {
          onMapClick?.({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        }}
        style={{ width: '100%', height: '100%' }}
      >
        <AttributionControl compact position="bottom-right" />
        {showNavControls && <NavigationControl position="top-right" showCompass />}

        {/* Optional ward polygons */}
        {wardPolygonsGeoJson && (
          <Source id="wards" type="geojson" data={wardPolygonsGeoJson}>
            <Layer
              id="wards-fill"
              type="fill"
              paint={{ 'fill-color': '#F28C28', 'fill-opacity': 0.08 }}
            />
            <Layer
              id="wards-line"
              type="line"
              paint={{ 'line-color': '#F28C28', 'line-width': 2, 'line-dasharray': [3, 2] }}
            />
          </Source>
        )}

        {/* Route polylines */}
        {routes.length > 0 && (
          <Source id="routes" type="geojson" data={routesGeoJson}>
            <Layer
              id="routes-alt"
              type="line"
              filter={['==', ['get', 'selected'], 0]}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': '#64748B', 'line-width': 5, 'line-opacity': 0.55 }}
            />
            <Layer
              id="routes-selected"
              type="line"
              filter={['==', ['get', 'selected'], 1]}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{
                'line-color': ['case', ['==', ['get', 'isSmoother'], 1], '#16A34A', '#F28C28'],
                'line-width': 6,
                'line-opacity': 0.95,
              }}
            />
          </Source>
        )}

        {/* Optional heatmap layer */}
        {heatmapMode && (
          <Source id="hazards-heat" type="geojson" data={heatmapGeoJson}>
            <Layer
              id="hazards-heatmap"
              type="heatmap"
              paint={{
                'heatmap-weight': ['get', 'weight'],
                'heatmap-intensity': 1.2,
                'heatmap-radius': 28,
                'heatmap-opacity': 0.75,
                'heatmap-color': [
                  'interpolate',
                  ['linear'],
                  ['heatmap-density'],
                  0,
                  'rgba(20, 37, 54, 0)',
                  0.3,
                  '#FCD34D',
                  0.65,
                  '#F28C28',
                  1,
                  '#DC2626',
                ],
              }}
            />
          </Source>
        )}

        {/* Hazard & cluster SVG markers */}
        {renderItems.map((item) =>
          item.type === 'single' ? (
            <Marker
              key={item.hazard.id}
              latitude={item.hazard.lat}
              longitude={item.hazard.lng}
              anchor="bottom"
            >
              <HazardPin
                category={item.hazard.category}
                severity={item.hazard.severity}
                status={item.hazard.trust_status}
                selected={selectedHazardId === item.hazard.id}
                isFresh={
                  nowMs - new Date(item.hazard.last_confirmed_at).getTime() <
                  2 * 60 * 60 * 1000
                }
                onClick={() => onSelectHazard?.(item.hazard)}
                ariaLabel={`${HAZARD_CATEGORIES[item.hazard.category]?.label ?? item.hazard.category} at ${item.hazard.landmark || item.hazard.address}`}
              />
            </Marker>
          ) : (
            <Marker key={item.key} latitude={item.lat} longitude={item.lng} anchor="center">
              <ClusterPin
                count={item.count}
                worstSeverity={item.worstSeverity}
                onClick={() => {
                  mapRef.current?.getMap().flyTo({
                    center: [item.lng, item.lat],
                    zoom: Math.min(currentZoom + 2, 16),
                    duration: 380,
                  });
                }}
              />
            </Marker>
          ),
        )}

        {/* Draggable report pin */}
        {draggablePin && (
          <Marker
            latitude={draggablePin.lat}
            longitude={draggablePin.lng}
            anchor="bottom"
            draggable
            onDragEnd={(e) => onDragPin?.({ lat: e.lngLat.lat, lng: e.lngLat.lng })}
          >
            <div className="flex flex-col items-center">
              <div className="h-9 w-9 rounded-full border-4 border-white bg-[#F28C28] shadow-lg" />
              <div className="h-3 w-1 rounded-b bg-[#142536]" />
            </div>
          </Marker>
        )}

        {/* Blue user location dot + heading cone */}
        {userLocation && (
          <Marker latitude={userLocation.lat} longitude={userLocation.lng} anchor="center">
            <div className="relative flex h-12 w-12 items-center justify-center" aria-label="Your location">
              <span className="absolute h-10 w-10 rounded-full bg-blue-500/20" />
              {typeof userLocation.heading === 'number' && (
                <div
                  className="absolute -top-2 h-0 w-0 border-l-[7px] border-r-[7px] border-b-[14px] border-l-transparent border-r-transparent border-b-blue-500/70"
                  style={{
                    transform: `rotate(${userLocation.heading}deg)`,
                    transformOrigin: 'center 26px',
                  }}
                />
              )}
              <span className="h-4 w-4 rounded-full border-[2.5px] border-white bg-blue-600 shadow-md" />
            </div>
          </Marker>
        )}
      </Map>
    </div>
  );
}
