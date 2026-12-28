'use client';

import React from 'react';
import { SEVERITY_HEX, type HazardCategory, type HazardSeverity, type TrustStatus } from '@/types/roadsense';

/** Crafted single-stroke vector glyphs sized for crisp 32x36 civic map pins. */
export function CategoryGlyph({
  category,
  className = '',
  strokeWidth = 1.9,
}: {
  category: HazardCategory;
  className?: string;
  strokeWidth?: number;
}) {
  switch (category) {
    case 'pothole':
      return (
        <g className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
          <ellipse cx="14" cy="13.8" rx="5.6" ry="3.2" />
          <path d="M9.6 14.5c1.3 1.2 7.5 1.2 8.8 0" strokeOpacity="0.65" />
        </g>
      );
    case 'waterlogged_road':
      return (
        <g className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
          <path d="M7.6 12.6c1.5-1.7 3-1.7 4.4 0s2.9 1.7 4.4 0 2.6-1.5 3.9-.1" />
          <path d="M8.6 16.4c1.3-1.4 2.5-1.4 3.8 0s2.5 1.4 3.8 0 2.1-1.1 3.1 0" />
        </g>
      );
    case 'open_drain':
      return (
        <g className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth - 0.15} strokeLinecap="round">
          <rect x="8.8" y="9.2" width="10.4" height="9.4" rx="2" />
          <path d="M12.2 9.4v9M15.8 9.4v9M9 13.9h10" />
        </g>
      );
    case 'damaged_manhole':
      return (
        <g className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
          <circle cx="14" cy="13.8" r="5" />
          <path d="M10.7 10.5l6.6 6.6M17.3 10.5l-6.6 6.6" strokeWidth={strokeWidth - 0.25} />
        </g>
      );
    case 'road_construction':
    case 'loose_gravel_debris':
      return (
        <g className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 8.2l5.2 9.6H8.8L14 8.2z" />
          <path d="M11.6 14.8h4.8" />
        </g>
      );
    case 'uneven_surface':
      return (
        <path
          className={className}
          d="M7.5 15.8l3.2-3.6 2.8 3.6 3.5-4.4 3.5 4.4"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'road_cracks':
      return (
        <path
          className={className}
          d="M14.2 8.2l-2.3 3.9 3.6 1.8-2.1 4.6"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'fallen_tree_obstruction':
      return (
        <g className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
          <path d="M8.2 16h11.6" />
          <path d="M11.5 16l2.2-4.6M15.8 16l-1.3-3" />
          <circle cx="13.8" cy="10.2" r="1.4" fill="currentColor" stroke="none" />
        </g>
      );
    case 'damaged_edge':
      return (
        <path
          className={className}
          d="M9.5 18.2V9.2m4.2 9v-2.8l2.8-1.9-2-4.3"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    default:
      return (
        <path
          className={className}
          d="M14 9.2v5.4m0 3.1v.2"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth + 0.3}
          strokeLinecap="round"
        />
      );
  }
}

export function HazardPin({
  category,
  severity,
  status,
  selected = false,
  isFresh = false,
  onClick,
  ariaLabel,
}: {
  category: HazardCategory;
  severity: HazardSeverity;
  status: TrustStatus;
  selected?: boolean;
  isFresh?: boolean;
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
      className="rs-pressable group relative flex h-11 w-11 items-center justify-center focus:outline-none"
      style={{
        transform: selected ? 'translateY(-6px) scale(1.22)' : 'scale(1)',
        transition: 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1)',
        zIndex: selected ? 20 : isFresh ? 10 : 1,
      }}
    >
      {/* Living radar pulse strictly on fresh reports (<2h) or single ripple on selection */}
      {(selected || (isFresh && !isResolved && !isStale)) && (
        <span
          className="pointer-events-none absolute h-9 w-9 rounded-full animate-ping"
          style={{
            backgroundColor: fill,
            opacity: selected ? 0.34 : 0.22,
            animationDuration: selected ? '700ms' : '2400ms',
            animationIterationCount: selected ? 1 : 'infinite',
          }}
        />
      )}

      {/* Grounded contact shadow ellipse */}
      <span
        className="pointer-events-none absolute bottom-0.5 h-1.5 w-4 rounded-full bg-black/25 blur-[2px]"
        style={{ transform: selected ? 'scale(1.15)' : 'scale(1)', opacity: selected ? 0.45 : 0.7 }}
      />

      <svg
        width="34"
        height="39"
        viewBox="0 0 28 34"
        fill="none"
        aria-hidden="true"
        className="relative drop-shadow-[0_3px_6px_rgba(17,29,43,0.28)]"
      >
        <path
          d="M14 33C14 33 26 21.8 26 13.6C26 6.7 20.6 1.2 14 1.2C7.4 1.2 2 6.7 2 13.6C2 21.8 14 33 14 33Z"
          fill={fill}
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeDasharray={isStale ? '3.2 2.2' : undefined}
        />
        {/* Subtle inner depth ring */}
        <circle cx="14" cy="13.6" r="9.4" fill="rgba(255,255,255,0.12)" />
        <g className="text-white">
          <CategoryGlyph category={category} />
        </g>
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
  const size = count >= 10 ? 44 : count >= 5 ? 40 : 36;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={`${count} road hazards in this area`}
      className="rs-pressable relative flex items-center justify-center rounded-full border-[2.5px] border-white font-mono text-xs font-bold tabular-nums text-white shadow-[0_6px_16px_-2px_rgba(17,29,43,0.34)]"
      style={{
        width: size,
        height: size,
        backgroundColor: fill,
      }}
    >
      <span
        className="pointer-events-none absolute -inset-1.5 rounded-full opacity-22"
        style={{ backgroundColor: fill }}
      />
      <span className="relative">{count}</span>
    </button>
  );
}
