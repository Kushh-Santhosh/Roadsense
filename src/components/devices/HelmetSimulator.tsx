'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Radio } from 'lucide-react';
import { decodeAlertPacket, PATTERN_DESCRIPTIONS, type AlertPacket } from '@/lib/ble/protocol';

export function HelmetSimulator({
  lastPacketBytes,
  intensity = 80,
}: {
  lastPacketBytes: Uint8Array | null;
  intensity?: number;
}) {
  const decoded = useMemo<AlertPacket | null>(() => {
    if (!lastPacketBytes) return null;
    try {
      return decodeAlertPacket(lastPacketBytes);
    } catch {
      return null;
    }
  }, [lastPacketBytes]);

  const [pulsedSeq, setPulsedSeq] = useState<number | null>(null);

  useEffect(() => {
    if (!decoded) return;
    const startTimer = window.setTimeout(() => setPulsedSeq(decoded.seq), 0);
    const stopTimer = window.setTimeout(() => setPulsedSeq(null), 1150);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(stopTimer);
    };
  }, [decoded]);

  const pulsing = decoded !== null && pulsedSeq === decoded.seq;

  const hexDump = lastPacketBytes
    ? Array.from(lastPacketBytes)
        .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
        .join(' ')
    : '01 00 00 00 00 00 00 00';

  const ringColor =
    decoded?.severity === 3
      ? '#DC2626'
      : decoded?.severity === 2
        ? '#D97706'
        : '#F28C28';

  return (
    <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-[var(--rs-orange)]" />
          <h3 className="text-sm font-bold text-[var(--rs-text)]">Virtual helmet simulator</h3>
        </div>
        <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          Prototype hardware: in development
        </span>
      </div>

      {/* Designed SVG clip-on helmet module */}
      <div className="relative flex h-44 items-center justify-center rounded-xl bg-[var(--rs-surface-muted)] overflow-hidden">
        {pulsing && (
          <>
            <span
              className="absolute h-28 w-28 rounded-full border-2 opacity-75 animate-ping"
              style={{ borderColor: ringColor, animationIterationCount: 2 }}
            />
            <span
              className="absolute h-40 w-40 rounded-full border opacity-50 animate-ping"
              style={{ borderColor: ringColor, animationDuration: '900ms', animationIterationCount: 1 }}
            />
          </>
        )}

        <svg width="200" height="140" viewBox="0 0 200 140" fill="none" aria-label="Clip-on helmet module diagram">
          {/* Helmet shell silhouette (no drilling/cutting) */}
          <path
            d="M42 98C42 54 72 24 114 24C146 24 166 44 168 74L142 78L138 106C124 114 102 118 76 116L42 98Z"
            fill="#142536"
            stroke="#334155"
            strokeWidth="2.5"
          />
          {/* Visor */}
          <path
            d="M118 46C140 46 156 54 166 72L134 78C124 72 116 64 118 46Z"
            fill="#38BDF8"
            fillOpacity="0.22"
            stroke="#94A3B8"
            strokeWidth="1.5"
          />
          {/* Removable clip-on RoadSense pod */}
          <rect
            x="64"
            y="84"
            width="42"
            height="20"
            rx="7"
            fill="#1E354D"
            stroke={pulsing ? ringColor : '#F28C28'}
            strokeWidth="2.5"
          />
          <circle
            cx="85"
            cy="94"
            r="4.5"
            fill={pulsing ? ringColor : '#F28C28'}
          />
          <rect x="70" y="92" width="6" height="4" rx="2" fill="#94A3B8" />
        </svg>
        <p className="absolute bottom-2 inset-x-0 text-center font-mono text-[10px] tracking-wide text-[var(--rs-text-muted)]">
          Clip-on pod · no shell cutting · {intensity}%
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60 p-3 text-xs sm:grid-cols-2">
        <div>
          <p className="text-[11px] text-[var(--rs-text-muted)]">Raw BLE frame (8 bytes)</p>
          <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--rs-text)]">
            {hexDump}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--rs-text-muted)]">Decoded pattern</p>
          <p className="mt-0.5 font-medium text-[var(--rs-text)]">
            {decoded ? PATTERN_DESCRIPTIONS[decoded.patternId]?.label : 'Standby — waiting for alert'}
          </p>
        </div>
      </div>
    </div>
  );
}
