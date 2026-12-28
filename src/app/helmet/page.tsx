'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { HelmetSimulator } from '@/components/devices/HelmetSimulator';
import { encodeAlertPacket, PROTOCOL_VERSION } from '@/lib/ble/protocol';

export default function HelmetStoryPage() {
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [seq, setSeq] = useState(0);

  const fire = (severity: 1 | 2 | 3, patternId: 1 | 2 | 3) => {
    const next = (seq + 1) & 0xff;
    setSeq(next);
    setBytes(
      encodeAlertPacket({
        version: PROTOCOL_VERSION,
        msgType: 0x01,
        category: 1,
        severity,
        distanceM: severity === 3 ? 60 : 200,
        patternId,
        seq: next,
      }),
    );
  };

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/app">
            <Logo variant="compact" size="md" />
          </Link>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            Prototype hardware: in development
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">The RoadSense Clip-On Helmet Module</h1>
          <p className="text-sm text-[var(--rs-text-muted)] max-w-2xl">
            Designed as a removable clip-on pod — no drilling or cutting of the helmet shell or
            liner. Your phone handles GPS, internet, and hazard matching; the helmet pod simply
            receives an 8-byte Bluetooth LE frame and plays a distinct haptic rhythm. It has not
            yet been built or road-tested.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fire(1, 1)}
            className="min-h-11 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-4 text-sm font-semibold"
          >
            Moderate buzz
          </button>
          <button
            type="button"
            onClick={() => fire(2, 2)}
            className="min-h-11 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-bold text-[#142536]"
          >
            High double-buzz
          </button>
          <button
            type="button"
            onClick={() => fire(3, 3)}
            className="min-h-11 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white"
          >
            Critical triple-pulse
          </button>
        </div>

        <HelmetSimulator lastPacketBytes={bytes} intensity={85} />
      </main>
    </div>
  );
}
