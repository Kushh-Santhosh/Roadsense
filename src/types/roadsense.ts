export type HazardCategory =
  | 'pothole'
  | 'waterlogged_road'
  | 'open_drain'
  | 'damaged_manhole'
  | 'road_construction'
  | 'loose_gravel_debris'
  | 'uneven_surface'
  | 'road_cracks'
  | 'fallen_tree_obstruction'
  | 'damaged_edge'
  | 'other';

export type HazardSeverity = 'critical' | 'high' | 'moderate';

export type TrustStatus =
  | 'NEWLY_REPORTED'
  | 'UNDER_REVIEW'
  | 'COMMUNITY_CORROBORATED'
  | 'RECENTLY_CONFIRMED'
  | 'DISPUTED'
  | 'STALE_NEEDS_RECONFIRMATION'
  | 'RESOLUTION_SUBMITTED'
  | 'CONFIRMED_RESOLVED';

export type WorkOrderStatus =
  | 'new'
  | 'assigned'
  | 'in_progress'
  | 'repair_done'
  | 'closed'
  | 'reopened'
  | 'rejected';

export type OfficerRole =
  | 'ward_engineer'
  | 'division_head'
  | 'corporation_admin'
  | 'field_engineer';

export type PlatformRole = 'rider' | 'platform_admin';

export type SideOfRoad = 'left' | 'center' | 'right' | 'full_width';

export interface CategoryMeta {
  id: HazardCategory;
  label: string;
  labelKn: string;
  defaultSeverity: HazardSeverity;
  bleCode: number;
  primary: boolean;
  spokenWarningEn: string;
  spokenWarningKn: string;
}

export const HAZARD_CATEGORIES: Record<HazardCategory, CategoryMeta> = {
  pothole: {
    id: 'pothole',
    label: 'Pothole',
    labelKn: 'ರಸ್ತೆ ಗುಂಡಿ',
    defaultSeverity: 'critical',
    bleCode: 1,
    primary: true,
    spokenWarningEn: 'Pothole ahead',
    spokenWarningKn: 'ಮುಂದೆ ರಸ್ತೆ ಗುಂಡಿ ಇದೆ',
  },
  waterlogged_road: {
    id: 'waterlogged_road',
    label: 'Waterlogged road',
    labelKn: 'ನೀರು ನಿಂತ ರಸ್ತೆ',
    defaultSeverity: 'high',
    bleCode: 2,
    primary: true,
    spokenWarningEn: 'Waterlogged road ahead. Road surface may be uneven. Proceed carefully.',
    spokenWarningKn: 'ಮುಂದೆ ನೀರು ನಿಂತ ರಸ್ತೆ ಇದೆ. ರಸ್ತೆ ಸಮತಟ್ಟಾಗಿಲ್ಲದಿರಬಹುದು. ಎಚ್ಚರಿಕೆಯಿಂದ ಸಾಗಿ.',
  },
  open_drain: {
    id: 'open_drain',
    label: 'Open drain',
    labelKn: 'ತೆರೆದ ಚರಂಡಿ',
    defaultSeverity: 'critical',
    bleCode: 3,
    primary: true,
    spokenWarningEn: 'Open drain ahead',
    spokenWarningKn: 'ಮುಂದೆ ತೆರೆದ ಚರಂಡಿ ಇದೆ',
  },
  damaged_manhole: {
    id: 'damaged_manhole',
    label: 'Manhole',
    labelKn: 'ಮ್ಯಾನ್‌ಹೋಲ್',
    defaultSeverity: 'critical',
    bleCode: 4,
    primary: true,
    spokenWarningEn: 'Damaged manhole ahead',
    spokenWarningKn: 'ಮುಂದೆ ಹಾನಿಗೊಳಗಾದ ಮ್ಯಾನ್‌ಹೋಲ್ ಇದೆ',
  },
  road_construction: {
    id: 'road_construction',
    label: 'Debris / construction',
    labelKn: 'ಕಾಮಗಾರಿ / ಅವಶೇಷ',
    defaultSeverity: 'high',
    bleCode: 5,
    primary: true,
    spokenWarningEn: 'Road work or debris ahead',
    spokenWarningKn: 'ಮುಂದೆ ರಸ್ತೆ ಕಾಮಗಾರಿ ಇದೆ',
  },
  uneven_surface: {
    id: 'uneven_surface',
    label: 'Uneven road',
    labelKn: 'ಏರುಪೇರಾದ ರಸ್ತೆ',
    defaultSeverity: 'moderate',
    bleCode: 6,
    primary: true,
    spokenWarningEn: 'Uneven road surface ahead',
    spokenWarningKn: 'ಮುಂದೆ ಏರುಪೇರಾದ ರಸ್ತೆ ಇದೆ',
  },
  road_cracks: {
    id: 'road_cracks',
    label: 'Road cracks',
    labelKn: 'ರಸ್ತೆ ಬಿರುಕು',
    defaultSeverity: 'moderate',
    bleCode: 7,
    primary: false,
    spokenWarningEn: 'Cracked road surface ahead',
    spokenWarningKn: 'ಮುಂದೆ ರಸ್ತೆಯಲ್ಲಿ ಬಿರುಕುಗಳಿವೆ',
  },
  fallen_tree_obstruction: {
    id: 'fallen_tree_obstruction',
    label: 'Fallen tree',
    labelKn: 'ಬಿದ್ದ ಮರ',
    defaultSeverity: 'high',
    bleCode: 8,
    primary: false,
    spokenWarningEn: 'Fallen tree or obstruction ahead',
    spokenWarningKn: 'ಮುಂದೆ ಮರ ಬಿದ್ದಿದೆ, ಎಚ್ಚರಿಕೆ',
  },
  damaged_edge: {
    id: 'damaged_edge',
    label: 'Damaged edge',
    labelKn: 'ಹಾನಿಗೊಳಗಾದ ಅಂಚು',
    defaultSeverity: 'moderate',
    bleCode: 9,
    primary: false,
    spokenWarningEn: 'Damaged road edge ahead',
    spokenWarningKn: 'ಮುಂದೆ ರಸ್ತೆಯ ಅಂಚು ಹಾನಿಗೊಳಗಾಗಿದೆ',
  },
  loose_gravel_debris: {
    id: 'loose_gravel_debris',
    label: 'Loose gravel',
    labelKn: 'ಸಡಿಲ ಜಲ್ಲಿ',
    defaultSeverity: 'high',
    bleCode: 5,
    primary: false,
    spokenWarningEn: 'Loose gravel ahead',
    spokenWarningKn: 'ಮುಂದೆ ಸಡಿಲ ಜಲ್ಲಿ ಇದೆ',
  },
  other: {
    id: 'other',
    label: 'Other hazard',
    labelKn: 'ಇತರೆ ಅಪಾಯ',
    defaultSeverity: 'moderate',
    bleCode: 15,
    primary: false,
    spokenWarningEn: 'Road hazard ahead',
    spokenWarningKn: 'ಮುಂದೆ ರಸ್ತೆ ಅಪಾಯ ಇದೆ',
  },
};

export const PRIMARY_CATEGORIES: CategoryMeta[] = Object.values(HAZARD_CATEGORIES).filter(
  (c) => c.primary,
);

export const MORE_CATEGORIES: CategoryMeta[] = Object.values(HAZARD_CATEGORIES).filter(
  (c) => !c.primary,
);

export const TRUST_STATUS_LABELS: Record<TrustStatus, string> = {
  NEWLY_REPORTED: 'Newly reported',
  UNDER_REVIEW: 'Under review',
  COMMUNITY_CORROBORATED: 'Community confirmed',
  RECENTLY_CONFIRMED: 'Recently confirmed',
  DISPUTED: 'Disputed',
  STALE_NEEDS_RECONFIRMATION: 'Needs reconfirmation',
  RESOLUTION_SUBMITTED: 'Repair done · confirm?',
  CONFIRMED_RESOLVED: 'Confirmed fixed',
};

export const TRUST_STATUS_COLORS: Record<TrustStatus, { bg: string; text: string; border: string }> = {
  NEWLY_REPORTED: {
    bg: 'bg-sky-50 dark:bg-sky-950/60',
    text: 'text-sky-800 dark:text-sky-200',
    border: 'border-sky-200 dark:border-sky-800',
  },
  UNDER_REVIEW: {
    bg: 'bg-indigo-50 dark:bg-indigo-950/60',
    text: 'text-indigo-800 dark:text-indigo-200',
    border: 'border-indigo-200 dark:border-indigo-800',
  },
  COMMUNITY_CORROBORATED: {
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    text: 'text-amber-800 dark:text-amber-200',
    border: 'border-amber-200 dark:border-amber-800',
  },
  RECENTLY_CONFIRMED: {
    bg: 'bg-red-50 dark:bg-red-950/60',
    text: 'text-red-800 dark:text-red-200',
    border: 'border-red-200 dark:border-red-800',
  },
  DISPUTED: {
    bg: 'bg-orange-50 dark:bg-orange-950/60',
    text: 'text-orange-800 dark:text-orange-200',
    border: 'border-orange-200 dark:border-orange-800',
  },
  STALE_NEEDS_RECONFIRMATION: {
    bg: 'bg-slate-100 dark:bg-slate-800/80',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-dashed border-slate-400 dark:border-slate-500',
  },
  RESOLUTION_SUBMITTED: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    text: 'text-emerald-800 dark:text-emerald-200',
    border: 'border-emerald-300 dark:border-emerald-800',
  },
  CONFIRMED_RESOLVED: {
    bg: 'bg-green-50 dark:bg-green-950/60',
    text: 'text-green-800 dark:text-green-200',
    border: 'border-green-300 dark:border-green-800',
  },
};

export const SEVERITY_HEX: Record<HazardSeverity | 'stale' | 'resolved', string> = {
  critical: '#DC2626',
  high: '#D97706',
  moderate: '#CA8A04',
  stale: '#64748B',
  resolved: '#16A34A',
};

export interface MapHazard {
  id: string;
  category: HazardCategory;
  severity: HazardSeverity;
  lat: number;
  lng: number;
  address: string;
  landmark: string | null;
  side_of_road: SideOfRoad | null;
  ward_id: string | null;
  ward_name: string | null;
  corporation_name: string | null;
  trust_status: TrustStatus;
  primary_photo_path: string | null;
  first_reported_at: string;
  last_confirmed_at: string;
  reports_count: number;
  still_there_count: number;
  gone_count: number;
  is_demo: boolean;
}

export interface UserProfile {
  id: string;
  display_name: string;
  home_area: string | null;
  language: 'en' | 'kn';
  theme: 'light' | 'dark' | 'system';
  trust_level: number;
  reports_count: number;
  confirmations_count: number;
  platform_role: PlatformRole;
  onboarding_completed: boolean;
  alert_distance_m: number;
  voice_enabled: boolean;
  vibration_enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  is_demo: boolean;
}

export interface OfficerJurisdictionSummary {
  role: OfficerRole;
  ward_id: string | null;
  ward_name: string | null;
  division_id: string | null;
  corporation_id: string | null;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60_000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
