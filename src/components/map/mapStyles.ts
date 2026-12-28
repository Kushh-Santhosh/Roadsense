/**
 * Free OpenStreetMap vector tile styles via OpenFreeMap (no API key required).
 * Always preserves visible "© OpenStreetMap contributors" attribution.
 */
export const OPENFREEMAP_LIGHT_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const OPENFREEMAP_POSITRON_STYLE = 'https://tiles.openfreemap.org/styles/positron';
export const OPENFREEMAP_BRIGHT_STYLE = 'https://tiles.openfreemap.org/styles/bright';

/**
 * Clean dark-mode basemap using OpenFreeMap's OpenMapTiles vector endpoint
 * with a calm navy-slate palette tuned for RoadSense hazard pins.
 */
export const ROADSENSE_DARK_STYLE = {
  version: 8 as const,
  name: 'RoadSense Dark',
  sources: {
    openmaptiles: {
      type: 'vector' as const,
      url: 'https://tiles.openfreemap.org/planet',
      attribution: '© OpenStreetMap contributors · OpenFreeMap',
    },
  },
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  layers: [
    {
      id: 'background',
      type: 'background' as const,
      paint: { 'background-color': '#0b1520' },
    },
    {
      id: 'landuse-park',
      type: 'fill' as const,
      source: 'openmaptiles',
      'source-layer': 'park',
      paint: { 'fill-color': '#102420' },
    },
    {
      id: 'water',
      type: 'fill' as const,
      source: 'openmaptiles',
      'source-layer': 'water',
      paint: { 'fill-color': '#0f2740' },
    },
    {
      id: 'building',
      type: 'fill' as const,
      source: 'openmaptiles',
      'source-layer': 'building',
      minzoom: 13,
      paint: { 'fill-color': '#122030', 'fill-outline-color': '#1a2d42' },
    },
    {
      id: 'road-minor',
      type: 'line' as const,
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: ['in', 'class', 'minor', 'service', 'track'],
      paint: {
        'line-color': '#1b2c3f',
        'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 16, 4],
      },
    },
    {
      id: 'road-secondary',
      type: 'line' as const,
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: ['in', 'class', 'secondary', 'tertiary'],
      paint: {
        'line-color': '#263b52',
        'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 16, 7],
      },
    },
    {
      id: 'road-primary',
      type: 'line' as const,
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: ['in', 'class', 'primary', 'trunk', 'motorway'],
      paint: {
        'line-color': '#354f6c',
        'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.5, 16, 9],
      },
    },
    {
      id: 'road-labels',
      type: 'symbol' as const,
      source: 'openmaptiles',
      'source-layer': 'transportation_name',
      minzoom: 12,
      layout: {
        'symbol-placement': 'line',
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
      },
      paint: {
        'text-color': '#8ea3b8',
        'text-halo-color': '#0b1520',
        'text-halo-width': 1.2,
      },
    },
    {
      id: 'place-labels',
      type: 'symbol' as const,
      source: 'openmaptiles',
      'source-layer': 'place',
      filter: ['in', 'class', 'city', 'suburb', 'neighbourhood', 'quarter'],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
        'text-font': ['Noto Sans Bold'],
        'text-size': ['match', ['get', 'class'], 'city', 16, 'suburb', 12, 10],
      },
      paint: {
        'text-color': '#cbd5e1',
        'text-halo-color': '#0b1520',
        'text-halo-width': 1.5,
      },
    },
  ],
};
