'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
  Car,
  Check,
  Navigation,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { bearingDeg, haversineDistanceM, type LatLng } from '@/lib/geo';
import { WarningEngine, type EmittedWarning } from '@/lib/warning-engine/engine';
import { encodeAlertPacket, PATTERN_DESCRIPTIONS, PROTOCOL_VERSION } from '@/lib/ble/protocol';
import { helmetBleClient } from '@/lib/ble/client';
import { requestWakeLock, speakWarning, triggerVibration } from '@/lib/device/output';
import { useAppLocale } from '@/components/providers/AppProviders';
import type { MapHazard } from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#0b1520]" />,
});

// Real Bengaluru demo corridor: Indiranagar 100ft Rd -> Old Airport Rd -> Koramangala Sony World
const SIM_TRACK: LatLng[] = [
  { lat: 12.9784, lng: 77.6382 },
  { lat: 12.9752, lng: 77.6396 },
  { lat: 12.9721, lng: 77.6410 },
  { lat: 12.9685, lng: 77.6435 },
  { lat: 12.9665, lng: 77.6485 },
  { lat: 12.9590, lng: 77.6430 },
  { lat: 12.9510, lng: 77.6360 },
  { lat: 12.9420, lng: 77.6270 },
  { lat: 12.9389, lng: 77.6258 },
  { lat: 12.9354, lng: 77.6248 },
];

interface BumpCandidate {
  id: string;
  peakG: number;
  speedKmh: number;
  location: LatLng;
}

export default function RideModePage() {
  const { locale } = useAppLocale();
  const engineRef = useRef(new WarningEngine());
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const seqRef = useRef(0);

  const [mode, setMode] = useState<'idle' | 'primer' | 'riding' | 'summary'>('idle');
  const [simulated, setSimulated] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 5>(2);
  const [carLayout, setCarLayout] = useState(false);
  const [muted, setMuted] = useState(false);
  const [alertDistanceM] = useState(300);

  const [hazards, setHazards] = useState<MapHazard[]>([]);
  const [riderPos, setRiderPos] = useState<LatLng>(SIM_TRACK[0]!);
  const [heading, setHeading] = useState<number>(160);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [distanceM, setDistanceM] = useState(0);

  const [activeWarning, setActiveWarning] = useState<EmittedWarning | null>(null);
  const [warningsLog, setWarningsLog] = useState<EmittedWarning[]>([]);
  const [lastBleHex, setLastBleHex] = useState<string | null>(null);
  const [bumps, setBumps] = useState<BumpCandidate[]>([]);

  // Load nearby hazards from Supabase
  const loadHazards = async () => {
    const supabase = createClient();
    const { data } = await supabase.rpc('hazards_in_view', {
      min_lng: 77.45,
      min_lat: 12.82,
      max_lng: 77.8,
      max_lat: 13.15,
      p_include_resolved: false,
    });
    const list = (data as MapHazard[]) ?? [];
    setHazards(list);
    return list;
  };

  const dispatchWarning = async (w: EmittedWarning) => {
    setActiveWarning(w);
    setWarningsLog((prev) => [w, ...prev]);

    seqRef.current = (seqRef.current + 1) & 0xff;
    const pkt = encodeAlertPacket({
      version: PROTOCOL_VERSION,
      msgType: 0x01,
      category: w.categoryBleCode,
      severity: w.severity === 'critical' ? 3 : w.severity === 'high' ? 2 : 1,
      distanceM: w.distanceM,
      patternId: w.patternId,
      seq: seqRef.current,
    });
    setLastBleHex(
      Array.from(pkt)
        .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
        .join(' '),
    );
    await helmetBleClient.sendAlert({
      version: PROTOCOL_VERSION,
      msgType: 0x01,
      category: w.categoryBleCode,
      severity: w.severity === 'critical' ? 3 : w.severity === 'high' ? 2 : 1,
      distanceM: w.distanceM,
      patternId: w.patternId,
      seq: seqRef.current,
    });

    if (!muted) {
      speakWarning(w.spokenText, {
        language: locale,
        chime: true,
        severity: w.severity,
      });
    }
    triggerVibration(PATTERN_DESCRIPTIONS[w.patternId].pulses);
  };

  const startRideSession = async (isSim: boolean) => {
    engineRef.current.reset();
    setSimulated(isSim);
    setWarningsLog([]);
    setActiveWarning(null);
    setBumps([]);
    setDistanceM(0);
    setMode('riding');

    const loadedHazards = await loadHazards();
    wakeLockRef.current = await requestWakeLock();

    if (isSim) {
      // Simulate ride along real Bengaluru track
      setRiderPos(SIM_TRACK[0]!);
      setSpeedKmh(34);
      let idx = 0;

      // Immediately evaluate start point so riders/judges see responsive warning feedback
      const immediate = engineRef.current.evaluate(
        {
          location: SIM_TRACK[0]!,
          speedMs: 10,
          headingDeg: bearingDeg(SIM_TRACK[0]!, SIM_TRACK[1]!),
          accuracyM: 8,
          nowMs: Date.now(),
        },
        loadedHazards,
        { alertDistanceM, language: locale, routeGeometry: SIM_TRACK },
      );
      if (immediate) void dispatchWarning(immediate);

      const intervalMs = Math.max(450, Math.round(2200 / simSpeed));
      const timer = window.setInterval(() => {
        idx += 1;
        if (idx >= SIM_TRACK.length) {
          window.clearInterval(timer);
          setBumps([
            { id: 'bump-1', peakG: 2.8, speedKmh: 34, location: SIM_TRACK[4]! },
            { id: 'bump-2', peakG: 3.1, speedKmh: 30, location: SIM_TRACK[7]! },
          ]);
          setMode('summary');
          setSpeedKmh(0);
          return;
        }
        const prev = SIM_TRACK[idx - 1]!;
        const curr = SIM_TRACK[idx]!;
        const brg = bearingDeg(prev, curr);
        const segM = haversineDistanceM(prev, curr);
        setRiderPos(curr);
        setHeading(brg);
        setDistanceM((d) => d + Math.round(segM));

        const w = engineRef.current.evaluate(
          {
            location: curr,
            speedMs: 10,
            headingDeg: brg,
            accuracyM: 8,
            nowMs: Date.now(),
          },
          loadedHazards,
          { alertDistanceM, language: locale, routeGeometry: SIM_TRACK },
        );
        if (w) void dispatchWarning(w);
      }, intervalMs);

      (window as unknown as { __rsSimTimer?: number }).__rsSimTimer = timer;
    } else if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          const spd = pos.coords.speed ?? 0;
          setRiderPos(next);
          setSpeedKmh(Math.max(0, Math.round(spd * 3.6)));
          if (typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading)) {
            setHeading(pos.coords.heading);
          }
          const w = engineRef.current.evaluate(
            {
              location: next,
              speedMs: spd,
              headingDeg: pos.coords.heading,
              accuracyM: pos.coords.accuracy,
              nowMs: Date.now(),
            },
            loadedHazards,
            { alertDistanceM, language: locale },
          );
          if (w) void dispatchWarning(w);
        },
        () => toast.error('Location access is needed for live Ride Mode warnings.'),
        { enableHighAccuracy: true, maximumAge: 1000 },
      );
      (window as unknown as { __rsWatchId?: number }).__rsWatchId = watchId;
    }
  };

  const endRide = () => {
    const win = window as unknown as { __rsSimTimer?: number; __rsWatchId?: number };
    if (win.__rsSimTimer) window.clearInterval(win.__rsSimTimer);
    if (win.__rsWatchId !== undefined && navigator.geolocation) {
      navigator.geolocation.clearWatch(win.__rsWatchId);
    }
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
    setSpeedKmh(0);
    setMode('summary');
  };

  useEffect(() => {
    return () => {
      const win = window as unknown as { __rsSimTimer?: number; __rsWatchId?: number };
      if (win.__rsSimTimer) window.clearInterval(win.__rsSimTimer);
      if (win.__rsWatchId !== undefined && navigator.geolocation) {
        navigator.geolocation.clearWatch(win.__rsWatchId);
      }
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);

  if (mode === 'idle' || mode === 'primer') {
    return (
      <div className="mx-auto max-w-lg px-4 py-8 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Ride Mode</h1>
          <p className="text-sm text-[var(--rs-text-muted)]">
            Calm spoken warnings, phone vibration, car Bluetooth speakers, or your clip-on helmet
            module ahead of road hazards. Keep your eyes on the road.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4">
          <p className="text-xs font-medium text-[var(--rs-text-muted)]">
            {mode === 'primer'
              ? 'Next, your browser will ask for location access so RoadSense can watch for hazards ahead of you.'
              : 'Honest note: as a web app, Ride Mode needs your screen kept on for warnings. Background GPS comes with the future native app.'}
          </p>

          <button
            type="button"
            onClick={() => (mode === 'primer' ? startRideSession(false) : setMode('primer'))}
            className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-[var(--rs-orange)] text-base font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
          >
            <Navigation className="h-6 w-6" />
            <span>{mode === 'primer' ? 'Allow location & start ride' : 'Start live ride'}</span>
          </button>

          <div className="border-t border-[var(--rs-border)] pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Simulate ride (desk / judges)</span>
              <div className="flex items-center gap-1">
                {([1, 2, 5] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSimSpeed(s)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
                      simSpeed === s
                        ? 'bg-[var(--rs-navy)] text-white'
                        : 'bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)]'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => startRideSession(true)}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] text-sm font-semibold text-[var(--rs-text)] hover:border-[var(--rs-orange)]"
            >
              <Play className="h-4 w-4 text-[var(--rs-orange)]" />
              <span>Simulate Bengaluru ride ({simSpeed}x)</span>
            </button>

            <button
              type="button"
              onClick={() => setCarLayout((v) => !v)}
              className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${
                carLayout
                  ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)]/15 text-[var(--rs-text)]'
                  : 'border-[var(--rs-border)] text-[var(--rs-text-muted)]'
              }`}
            >
              <Car className="h-4 w-4" />
              <span>{carLayout ? 'Car layout: ON (extra-large text)' : 'Use Car layout'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'summary') {
    return (
      <div className="mx-auto max-w-lg px-4 py-8 space-y-5">
        <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 space-y-4">
          <h1 className="text-xl font-bold">Ride summary</h1>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-[var(--rs-surface-muted)] p-3">
              <p className="text-xs text-[var(--rs-text-muted)]">Distance</p>
              <p className="font-mono text-xl font-bold tabular-nums">
                {(distanceM / 1000).toFixed(1)} km
              </p>
            </div>
            <div className="rounded-xl bg-[var(--rs-surface-muted)] p-3">
              <p className="text-xs text-[var(--rs-text-muted)]">Warnings given</p>
              <p className="font-mono text-xl font-bold tabular-nums">{warningsLog.length}</p>
            </div>
          </div>

          {bumps.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[var(--rs-border)]">
              <p className="text-sm font-bold">
                We felt {bumps.length} sharp bumps. Want to report any?
              </p>
              {bumps.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--rs-border)] p-3 text-xs"
                >
                  <span>
                    Sensor candidate · {b.peakG.toFixed(1)} g at {b.speedKmh} km/h
                  </span>
                  <div className="flex gap-1.5">
                    <Link
                      href="/app/report"
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--rs-orange)] px-2.5 py-1.5 font-bold text-[#142536]"
                    >
                      <Check className="h-3 w-3" /> Report
                    </Link>
                    <button
                      type="button"
                      onClick={() => setBumps((prev) => prev.filter((x) => x.id !== b.id))}
                      className="rounded-lg border border-[var(--rs-border)] px-2.5 py-1.5"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMode('idle')}
            className="min-h-12 w-full rounded-xl bg-[var(--rs-navy)] text-sm font-semibold text-white"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  // Active Ride Mode cockpit
  return (
    <div className="relative flex h-[calc(100dvh-72px)] md:h-dvh flex-col bg-[#0a121b] text-white overflow-hidden">
      {simulated && (
        <div className="bg-[var(--rs-orange)] px-3 py-1.5 text-center text-xs font-bold text-[#142536]">
          Simulated location · Bengaluru demo track ({simSpeed}x)
        </div>
      )}

      {/* Heading-up 3D-tilted map */}
      <div className="relative flex-1 min-h-0">
        <RoadMap
          center={riderPos}
          zoom={15}
          bearing={heading}
          pitch={52}
          styleVariant="dark"
          hazards={hazards}
          userLocation={{ ...riderPos, heading }}
          className="h-full w-full"
        />

        {/* Next hazard warning banner */}
        {activeWarning && (
          <div
            role="status"
            aria-live="assertive"
            className={`absolute inset-x-3 top-3 z-20 rounded-2xl border p-4 shadow-2xl ${
              activeWarning.severity === 'critical'
                ? 'border-red-400 bg-red-950/95'
                : 'border-amber-400 bg-[#142536]/95'
            }`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 shrink-0 text-[var(--rs-orange)]" />
              <div className="space-y-1">
                <p className={carLayout ? 'text-xl font-bold' : 'text-base font-bold'}>
                  {activeWarning.spokenText}
                </p>
                {lastBleHex && (
                  <p className="font-mono text-[11px] text-slate-300">
                    Helmet BLE frame: {lastBleHex}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom high-contrast cockpit with 72px+ controls */}
      <div className="border-t border-slate-800 bg-[#0b1520] px-4 py-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Eyes on the road
            </p>
            <p className={carLayout ? 'font-mono text-4xl font-bold tabular-nums' : 'font-mono text-3xl font-bold tabular-nums'}>
              {speedKmh} <span className="text-base font-normal text-slate-400">km/h</span>
            </p>
          </div>
          <p className="font-mono text-xs text-slate-400 tabular-nums">
            {(distanceM / 1000).toFixed(1)} km · {warningsLog.length}{' '}
            {warningsLog.length === 1 ? 'alert' : 'alerts'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute voice warnings' : 'Mute voice warnings'}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border border-slate-700 bg-slate-900 text-xs font-semibold"
          >
            {muted ? <VolumeX className="h-6 w-6 text-slate-400" /> : <Volume2 className="h-6 w-6 text-[var(--rs-orange)]" />}
            <span>{muted ? 'Muted' : 'Voice ON'}</span>
          </button>

          <button
            type="button"
            onClick={endRide}
            className="col-span-2 flex min-h-[72px] items-center justify-center gap-2 rounded-2xl bg-red-600 text-lg font-bold text-white hover:bg-red-700"
          >
            <Square className="h-5 w-5 fill-current" />
            <span>End ride</span>
          </button>
        </div>
      </div>
    </div>
  );
}
