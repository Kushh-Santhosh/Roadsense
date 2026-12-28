import React from 'react';
import { MapPin } from 'lucide-react';

export default function RiderMapShellPage() {
  return (
    <div className="flex h-full min-h-[calc(100dvh-76px)] md:min-h-dvh flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-3 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--rs-surface-muted)] text-[var(--rs-orange)]">
          <MapPin className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-[var(--rs-text)]">Bengaluru Live Hazard Map</h1>
        <p className="text-sm text-[var(--rs-text-muted)]">
          MapLibre + OpenFreeMap vector basemap, real-time hazard pins, and place search will mount
          here in Phase 3.
        </p>
      </div>
    </div>
  );
}
