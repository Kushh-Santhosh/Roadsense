'use client';

import React from 'react';
import { SEVERITY_HEX, type HazardCategory, type HazardSeverity, type TrustStatus } from '@/types/roadsense';

function categoryGlyph(category: HazardCategory): React.ReactNode {
  switch (category) {
    case 'pothole':
      return <ellipse cx="14" cy="14" rx="5.5" ry="3.2" fill="none" stroke="white" strokeWidth="2" />;
    case 'waterlogged_road':
      return (
        <path
          d="M7.5 13.5c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4 0M8.5 17c1.4-1.5 2.6-1.5 4 0s2.6 1.5 4 0"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      );
    case 'open_drain':
      return (
        <path
          d="M9 10h10M9 14h10M9 18h10M11 9v10M17 9v10"
          stroke="white"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      );
    case 'damaged_manhole':
      return (
        <>
          <circle cx="14" cy="14" r="5" fill="none" stroke="white" strokeWidth="1.8" />
          <path d="M11 11l6 6M17 11l-6 6" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'road_construction':
    case 'loose_gravel_debris':
      return (
        <path
          d="M14 8l5.5 10h-11L14 8zm-3.2 7h6.4"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'uneven_surface':
      return (
        <path
          d="M7 16l3.5-4 3 4 3.5-5 4 5"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'road_cracks':
      return (
        <path
          d="M14 8l-2 4 4 2-2 5"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'fallen_tree_obstruction':
      return (
        <path
          d="M8 16h12M11 16l2-4m3 4l-1-3"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      );
    case 'damaged_edge':
      return (
        <path
          d="M9 18V9m4 9v-3l3-2-2-4"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    default:
      return (
        <path d="M14 9v6m0 3.2v.2" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
      );
  }
}

export function HazardPin({
  category,
  severity,
  status,
  selected = false,
  onClick,
  ariaLabel,
}: {
  category: HazardCategory;
  severity: HazardSeverity;
  status: TrustStatus;
  selected?: boolean;
  onClick?: () => void;
  ariaLabel: string;
}) {
  const isStale = status === 'STALE_NEEDS_RECONFIRMATION';
  const isResolved = status === 'CONFIRMED_RESOLVED' || status === 'RESOLUTION_SUBMITTED';
  const fill = isResolved
    ? SEVERITY_HEX.resolved
    : isStale
      ? SEVERITY_HEX.stale
      : SEVERITY_HEX[severity];

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      aria-label={ariaLabel}
      className="group relative flex h-10 w-10 items-center justify-center focus:outline-none"
      style={{
        transform: selected ? 'translateY(-4px) scale(1.18)' : 'scale(1)',
        transition: 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1)',
      }}
    >
      {selected && (
        <span
          className="absolute inset-0 rounded-full opacity-40 animate-ping"
          style={{
            backgroundColor: fill,
            animationIterationCount: 1,
            animationDuration: '650ms',
          }}
        />
      )}
      <svg width="32" height="36" viewBox="0 0 28 34" fill="none" aria-hidden="true">
        <path
          d="M14 33C14 33 26 21.6 26 13.5C26 6.6 20.6 1 14 1C7.4 1 2 6.6 2 13.5C2 21.6 14 33 14 33Z"
          fill={fill}
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeDasharray={isStale ? '3 2' : undefined}
        />
        {categoryGlyph(category)}
      </svg>
    </button>
  );
}

export function ClusterPin({
  count,
  worstSeverity,
  onClick,
}: {
  count: number;
  worstSeverity: HazardSeverity;
  onClick: () => void;
}) {
  const fill = SEVERITY_HEX[worstSeverity];
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={`${count} road hazards in this area`}
      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white font-mono text-xs font-bold tabular-nums text-white shadow-md transition-transform duration-150 hover:scale-105"
      style={{ backgroundColor: fill }}
    >
      {count}
    </button>
  );
}
