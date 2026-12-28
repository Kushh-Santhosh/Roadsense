import {
  angleDiffDeg,
  bearingDeg,
  distanceToPolylineM,
  haversineDistanceM,
  type LatLng,
} from '@/lib/geo';
import { HAZARD_CATEGORIES, type HazardSeverity, type MapHazard } from '@/types/roadsense';

export interface RiderState {
  location: LatLng;
  speedMs: number;
  headingDeg: number | null;
  accuracyM: number;
  nowMs: number;
}

export interface WarningEngineConfig {
  alertDistanceM: number; // default 300, range 100-500
  language: 'en' | 'kn';
  routeGeometry?: LatLng[];
}

export interface EmittedWarning {
  id: string;
  hazardIds: string[];
  severity: HazardSeverity;
  distanceM: number;
  isNowCue: boolean;
  isUncertainGps: boolean;
  spokenText: string;
  patternId: 1 | 2 | 3;
  categoryBleCode: number;
  primaryHazard: MapHazard;
}

const MAX_CANDIDATE_M = 1500;
const ROUTE_CORRIDOR_M = 25;
const HEADING_CONE_HALF_DEG = 35;
const MIN_HEADING_SPEED_MS = 8 / 3.6; // 8 km/h
const GLOBAL_COOLDOWN_MS = 20_000;
const CRITICAL_NOW_CUE_M = 60;
const MERGE_CLUSTER_M = 80;
const STALE_CUTOFF_MS = 30 * 24 * 60 * 60 * 1000;

export function smoothHeadings(headings: number[]): number | null {
  const recent = headings.slice(-5).filter((h) => Number.isFinite(h));
  if (recent.length === 0) return null;
  let sumSin = 0;
  let sumCos = 0;
  for (const h of recent) {
    const rad = (h * Math.PI) / 180;
    sumSin += Math.sin(rad);
    sumCos += Math.cos(rad);
  }
  return ((Math.atan2(sumSin, sumCos) * 180) / Math.PI + 360) % 360;
}

export function computeLeadDistanceM(speedMs: number, userMaxDistanceM: number): number {
  const dynamic = Math.max(120, speedMs * 10);
  return Math.min(Math.max(100, userMaxDistanceM), Math.round(dynamic));
}

function severityToPattern(severity: HazardSeverity): 1 | 2 | 3 {
  if (severity === 'critical') return 3;
  if (severity === 'high') return 2;
  return 1;
}

const SEVERITY_RANK: Record<HazardSeverity, number> = {
  moderate: 1,
  high: 2,
  critical: 3,
};

export class WarningEngine {
  private readonly warnedIds = new Set<string>();
  private readonly nowCuedIds = new Set<string>();
  private readonly headingWindow: number[] = [];
  private lastWarningMs = -Infinity;

  reset() {
    this.warnedIds.clear();
    this.nowCuedIds.clear();
    this.headingWindow.length = 0;
    this.lastWarningMs = -Infinity;
  }

  evaluate(
    rider: RiderState,
    hazards: MapHazard[],
    config: WarningEngineConfig,
  ): EmittedWarning | null {
    if (rider.headingDeg !== null && rider.speedMs >= MIN_HEADING_SPEED_MS) {
      this.headingWindow.push(rider.headingDeg);
      if (this.headingWindow.length > 5) this.headingWindow.shift();
    }

    const smoothedHeading = smoothHeadings(this.headingWindow);
    const leadDistanceM = computeLeadDistanceM(rider.speedMs, config.alertDistanceM);
    const riderAlongM = config.routeGeometry
      ? distanceToPolylineM(rider.location, config.routeGeometry).alongM
      : 0;

    // 1. Filter eligible active hazards ahead within lead window (or 60m critical cue)
    const eligible: Array<{ hazard: MapHazard; distanceM: number; isNowCue: boolean }> = [];

    for (const h of hazards) {
      if (h.trust_status === 'CONFIRMED_RESOLVED') continue;
      if (h.trust_status === 'STALE_NEEDS_RECONFIRMATION') {
        const ageMs = rider.nowMs - new Date(h.last_confirmed_at).getTime();
        if (ageMs > STALE_CUTOFF_MS) continue;
      }

      const dist = haversineDistanceM(rider.location, { lat: h.lat, lng: h.lng });
      if (dist > MAX_CANDIDATE_M) continue;

      // Ahead check
      if (config.routeGeometry && config.routeGeometry.length > 1) {
        const match = distanceToPolylineM({ lat: h.lat, lng: h.lng }, config.routeGeometry);
        if (match.distanceM > ROUTE_CORRIDOR_M) continue;
        if (match.alongM + 10 < riderAlongM) continue; // Already passed
      } else if (smoothedHeading !== null && rider.speedMs >= MIN_HEADING_SPEED_MS) {
        const b = bearingDeg(rider.location, { lat: h.lat, lng: h.lng });
        if (angleDiffDeg(smoothedHeading, b) > HEADING_CONE_HALF_DEG) continue;
      }

      const alreadyWarned = this.warnedIds.has(h.id);
      const isNowCue =
        alreadyWarned &&
        h.severity === 'critical' &&
        dist <= CRITICAL_NOW_CUE_M &&
        !this.nowCuedIds.has(h.id);

      if (!alreadyWarned && dist <= leadDistanceM) {
        eligible.push({ hazard: h, distanceM: Math.round(dist), isNowCue: false });
      } else if (isNowCue) {
        eligible.push({ hazard: h, distanceM: Math.round(dist), isNowCue: true });
      }
    }

    if (eligible.length === 0) return null;

    // Sort nearest first; prioritize critical now-cue even if global cooldown active
    eligible.sort((a, b) => a.distanceM - b.distanceM);
    const nearest = eligible[0]!;

    const cooldownActive = rider.nowMs - this.lastWarningMs < GLOBAL_COOLDOWN_MS;
    if (cooldownActive && !nearest.isNowCue) return null;

    // Merge hazards within 80m of the nearest hazard into a single calm message
    const cluster = eligible.filter(
      (e) =>
        e.isNowCue === nearest.isNowCue &&
        haversineDistanceM(
          { lat: nearest.hazard.lat, lng: nearest.hazard.lng },
          { lat: e.hazard.lat, lng: e.hazard.lng },
        ) <= MERGE_CLUSTER_M,
    );

    const worst = cluster.reduce(
      (w, cur) =>
        SEVERITY_RANK[cur.hazard.severity] > SEVERITY_RANK[w.hazard.severity] ? cur : w,
      nearest,
    );

    for (const item of cluster) {
      if (item.isNowCue) this.nowCuedIds.add(item.hazard.id);
      else this.warnedIds.add(item.hazard.id);
    }
    this.lastWarningMs = rider.nowMs;

    const isUncertainGps = rider.accuracyM > 40;
    const approxWord = isUncertainGps ? (config.language === 'kn' ? 'ಸುಮಾರು ' : 'about ') : '';
    const roundedDist = Math.max(10, Math.round(nearest.distanceM / 10) * 10);

    let spokenText = '';
    const catMeta = HAZARD_CATEGORIES[worst.hazard.category];

    if (cluster.length >= 2) {
      spokenText =
        config.language === 'kn'
          ? `ಮುಂದೆ ${cluster.length} ಅಪಾಯಗಳಿವೆ, ${approxWord}${roundedDist} ಮೀಟರ್.`
          : `${cluster.length} hazards ahead, ${approxWord}${roundedDist} metres.`;
    } else if (worst.hazard.category === 'waterlogged_road') {
      spokenText =
        config.language === 'kn' ? catMeta.spokenWarningKn : catMeta.spokenWarningEn;
    } else {
      const sideLabel =
        worst.hazard.side_of_road === 'center'
          ? 'in the middle lane'
          : worst.hazard.side_of_road && worst.hazard.side_of_road !== 'full_width'
            ? `on the ${worst.hazard.side_of_road} side`
            : '';
      const sideText = sideLabel && config.language === 'en' ? ` ${sideLabel} reported` : '';
      if (config.language === 'kn') {
        spokenText = `${catMeta?.spokenWarningKn ?? 'ಮುಂದೆ ರಸ್ತೆ ಅಪಾಯ ಇದೆ'}, ${approxWord}${roundedDist} ಮೀಟರ್.`;
      } else {
        spokenText = nearest.isNowCue
          ? `${catMeta?.label ?? 'Hazard'} right ahead${sideText}. Slow down.`
          : `${catMeta?.label ?? 'Hazard'} ahead${sideText}, ${approxWord}${roundedDist} metres.`;
      }
    }

    return {
      id: `warn-${worst.hazard.id}-${Math.round(rider.nowMs)}`,
      hazardIds: cluster.map((c) => c.hazard.id),
      severity: worst.hazard.severity,
      distanceM: roundedDist,
      isNowCue: nearest.isNowCue,
      isUncertainGps,
      spokenText,
      patternId: severityToPattern(worst.hazard.severity),
      categoryBleCode: catMeta?.bleCode ?? 15,
      primaryHazard: worst.hazard,
    };
  }
}
