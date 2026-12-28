/**
 * Official GBA Ward GeoJSON Importer
 *
 * Imports a GeoJSON FeatureCollection of ward polygons (such as OpenCity's
 * "GBA Wards Delimitation 2025" dataset, once verified for license compatibility)
 * into public.wards.
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/import-wards.ts path/to/wards.geojson
 */
import fs from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';

const geojsonPath = process.argv[2];
if (!geojsonPath) {
  console.error('Usage: npx tsx scripts/import-wards.ts <path-to-wards.geojson>');
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

interface WardFeature {
  type: 'Feature';
  properties: Record<string, unknown>;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: unknown;
  };
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function main() {
  const raw = await fs.readFile(geojsonPath!, 'utf-8');
  const fc = JSON.parse(raw) as { features: WardFeature[] };
  const supabase = createClient(url!, serviceKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: defaultDiv } = await supabase.from('divisions').select('id, corporation_id').limit(1).single();
  if (!defaultDiv) {
    throw new Error('No divisions found in database. Apply seed/migrations first.');
  }

  let imported = 0;
  for (const feature of fc.features) {
    const props = feature.properties ?? {};
    const wardName = String(props.ward_name ?? props.WARD_NAME ?? props.name ?? `Ward ${imported + 1}`);
    const wardNumber = Number(props.ward_no ?? props.WARD_NO ?? imported + 1);
    const slug = slugify(wardName);

    const multiPoly =
      feature.geometry.type === 'Polygon'
        ? { type: 'MultiPolygon', coordinates: [feature.geometry.coordinates] }
        : feature.geometry;

    const { error } = await supabase.from('wards').upsert(
      {
        division_id: defaultDiv.id,
        corporation_id: defaultDiv.corporation_id,
        ward_number: wardNumber,
        name: wardName,
        slug,
        boundary: JSON.stringify(multiPoly),
        is_demo: false,
      },
      { onConflict: 'slug' },
    );

    if (error) {
      console.warn(`Skipped ${wardName}: ${error.message}`);
    } else {
      imported += 1;
    }
  }

  console.log(`Imported ${imported} ward polygons from ${geojsonPath}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
