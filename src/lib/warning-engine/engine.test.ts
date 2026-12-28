import { describe, expect, it } from 'vitest';
import {
  computeLeadDistanceM,
  smoothHeadings,
  WarningEngine,
} from '@/lib/warning-engine/engine';
import type { MapHazard } from '@/types/roadsense';

const baseHazard = (overrides: Partial<MapHazard> = {}): MapHazard => ({
  id: 'h-1',
  category: 'pothole',
  severity: 'critical',
  lat: 12.9718, // ~200m north of 12.9700
  lng: 77.64,
  address: '100 Feet Road',
  landmark: 'CMH Signal',
  side_of_road: 'left',
  ward_id: null,
  ward_name: null,
  corporation_name: null,
  trust_status: 'COMMUNITY_CORROBORATED',
  primary_photo_path: null,
  first_reported_at: new Date().toISOString(),
  last_confirmed_at: new Date().toISOString(),
  reports_count: 3,
  still_there_count: 3,
  gone_count: 0,
  is_demo: true,
  ...overrides,
});

describe('WarningEngine', () => {
  it('computes dynamic lead distance capped by user setting', () => {
    expect(computeLeadDistanceM(5, 300)).toBe(120);
    expect(computeLeadDistanceM(15, 300)).toBe(150);
    expect(computeLeadDistanceM(40, 300)).toBe(300);
  });

  it('smooths headings correctly across 359/1 wrap-around', () => {
    const smoothed = smoothHeadings([355, 358, 2, 4]);
    expect(smoothed).not.toBeNull();
    expect(smoothed! > 355 || smoothed! < 5).toBe(true);
  });

  it('warns once ahead, respects heading cone, and issues 60m critical cue', () => {
    const engine = new WarningEngine();
    const h = baseHazard();

    // Facing south (180°) -> ignored
    const behind = engine.evaluate(
      { location: { lat: 12.97, lng: 77.64 }, speedMs: 10, headingDeg: 180, accuracyM: 10, nowMs: 1000 },
      [h],
      { alertDistanceM: 300, language: 'en' },
    );
    expect(behind).toBeNull();

    // Reset and face north (0°) -> warned
    engine.reset();
    const ahead = engine.evaluate(
      { location: { lat: 12.97, lng: 77.64 }, speedMs: 25, headingDeg: 0, accuracyM: 10, nowMs: 2000 },
      [h],
      { alertDistanceM: 300, language: 'en' },
    );
    expect(ahead).not.toBeNull();
    expect(ahead?.spokenText).toContain('Pothole ahead on the left side reported');

    // Same hazard at 180m -> deduped
    const deduped = engine.evaluate(
      { location: { lat: 12.9702, lng: 77.64 }, speedMs: 25, headingDeg: 0, accuracyM: 10, nowMs: 30_000 },
      [h],
      { alertDistanceM: 300, language: 'en' },
    );
    expect(deduped).toBeNull();

    // Critical hazard within 60m -> secondary "now" cue fires
    const nowCue = engine.evaluate(
      { location: { lat: 12.9714, lng: 77.64 }, speedMs: 10, headingDeg: 0, accuracyM: 10, nowMs: 35_000 },
      [h],
      { alertDistanceM: 300, language: 'en' },
    );
    expect(nowCue?.isNowCue).toBe(true);
  });

  it('merges hazards within 80m and uses uncertain wording when GPS > 40m', () => {
    const engine = new WarningEngine();
    const h1 = baseHazard({ id: 'h-1', lat: 12.9718, lng: 77.64 });
    const h2 = baseHazard({ id: 'h-2', lat: 12.972, lng: 77.64, category: 'open_drain' });

    const warning = engine.evaluate(
      { location: { lat: 12.97, lng: 77.64 }, speedMs: 25, headingDeg: 0, accuracyM: 55, nowMs: 1000 },
      [h1, h2],
      { alertDistanceM: 300, language: 'en' },
    );
    expect(warning?.hazardIds).toHaveLength(2);
    expect(warning?.spokenText).toContain('2 hazards ahead, about');
  });

  it('uses exact honest waterlogging wording', () => {
    const engine = new WarningEngine();
    const water = baseHazard({ id: 'w-1', category: 'waterlogged_road', severity: 'high' });
    const warning = engine.evaluate(
      { location: { lat: 12.97, lng: 77.64 }, speedMs: 25, headingDeg: 0, accuracyM: 10, nowMs: 1000 },
      [water],
      { alertDistanceM: 300, language: 'en' },
    );
    expect(warning?.spokenText).toBe(
      'Waterlogged road ahead. Road surface may be uneven. Proceed carefully.',
    );
  });
});
