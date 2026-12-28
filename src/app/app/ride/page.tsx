'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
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
import { CategoryGlyph } from '@/components/map/HazardPin';
import { SPRING_SHEET } from '@/components/ui/MotionPrimitives';
import { useAppLocale } from '@/components/providers/AppProviders';
import type { MapHazard } from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#080e16]" />,
});

// Real Bengaluru corridor: Indiranagar 100ft Rd -> Old Airport Rd -> Koramangala Sony World
const SIM_TRACK: LatLng[] = [
  { lat: 12.9784, lng: 77.6382 },
  { lat: 12.9752, lng: 77.6396 },
  { lat: 12.9721, lng: 77.641 },
  { lat: 12.9685, lng: 77.6435 },
  { lat: 12.9665, lng: 77.6485 },
  { lat: 12.959, lng: 77.643 },
  { lat: 12.951, lng: 77.636 },
  { lat: 12.942, lng: 77.627 },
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
  const [liveWarnDistM, setLiveWarnDistM] = useState<number | null>(null);
  const [warningsLog, setWarningsLog] = useState<EmittedWarning[]>([]);
  const [lastBleHex, setLastBleHex] = useState<string | null>(null);
  const [bumps, setBumps] = useState<BumpCandidate[]>([]);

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
    setLiveWarnDistM(w.distanceM);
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
    setLiveWarnDistM(null);
    setBumps([]);
    setDistanceM(0);
    setMode('riding');

    const loadedHazards = await loadHazards();
    wakeLockRef.current = await requestWakeLock();

    if (isSim) {
      setRiderPos(SIM_TRACK[0]!);
      setSpeedKmh(34);
      let idx = 0;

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
          { location: curr, speedMs: 10, headingDeg: brg, accuracyM: 8, nowMs: Date.now() },
          loadedHazards,
          { alertDistanceM, language: locale, routeGeometry: SIM_TRACK },
        );
        if (w) {
          void dispatchWarning(w);
        } else {
          setLiveWarnDistM((d) => (d !== null ? Math.max(0, d - 60) : null));
        }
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
      <div className="relative flex h-dvh w-full flex-col justify-end overflow-hidden bg-[#080E16]">
        {/* Live dimmed Bengaluru backdrop */}
        <div className="absolute inset-0 opacity-65">
          <RoadMap
            center={SIM_TRACK[2]!}
            zoom={13.5}
            pitch={40}
            styleVariant="dark"
            interactive={false}
            className="h-full w-full"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080E16] via-[#080E16]/65 to-transparent" />

        <Link
          href="/app"
          aria-label="Back to map"
          className="rs-pressable absolute left-4 top-0 mt-[max(env(safe-area-inset-top),12px)] z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur-xl text-white"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>

        {/* Bottom launch sheet */}
        <div className="relative z-10 mx-auto w-full max-w-lg px-4 pb-[max(env(safe-area-inset-bottom),24px)] space-y-5 text-white">
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold tracking-tight leading-[1.06]">
              Ride Mode
            </h1>
            <p className="text-sm text-slate-300 max-w-sm">
              {mode === 'primer'
                ? 'Next, your browser asks for location access so RoadSense can warn you ahead of hazards.'
                : 'Large-type, high-contrast warnings by voice, vibration, car audio, or the helmet prototype. Keep your screen on.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => (mode === 'primer' ? startRideSession(false) : setMode('primer'))}
            className="rs-pressable flex min-h-[72px] w-full items-center justify-center gap-3 rounded-full bg-[var(--rs-orange)] text-lg font-bold text-[#142536] shadow-[0_12px_28px_-6px_rgba(242,140,40,0.45)]"
          >
            <Navigation className="h-6 w-6" />
            <span>{mode === 'primer' ? 'Allow location & start' : 'Start live ride'}</span>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/8 backdrop-blur-xl border border-white/10 p-3">
            <button
              type="button"
              onClick={() => startRideSession(true)}
              className="rs-pressable inline-flex min-h-11 items-center gap-2 rounded-full bg-white/12 px-4 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Play className="h-3.5 w-3.5 text-[#F28C28]" />
              <span>Simulate Bengaluru ride</span>
            </button>
            <div className="flex items-center gap-1">
              {([1, 2, 5] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSimSpeed(s)}
                  className={`rs-pressable h-9 rounded-full px-3 font-mono text-xs font-semibold ${
                    simSpeed === s ? 'bg-white text-[#111D2B]' : 'text-slate-300'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCarLayout((v) => !v)}
            className="rs-pressable inline-flex items-center gap-2 text-xs font-medium text-slate-300"
          >
            <Car className="h-4 w-4 text-[#F28C28]" />
            <span>{carLayout ? 'Car layout enabled (extra-large text)' : 'Switch to Car layout'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'summary') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#080E16] px-4 py-8 text-white">
        <div className="w-full max-w-md space-y-6">
          <h1 className="font-display text-3xl font-bold tracking-tight">Ride summary</h1>

          <div className="grid grid-cols-2 divide-x divide-white/10 border-y border-white/10 py-4 text-center">
            <div>
              <p className="text-xs text-slate-400">Distance</p>
              <p className="font-mono text-3xl font-bold tabular-nums mt-0.5">
                {(distanceM / 1000).toFixed(1)} <span className="text-sm font-normal text-slate-400">km</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Warnings</p>
              <p className="font-mono text-3xl font-bold tabular-nums mt-0.5">
                {warningsLog.length}
              </p>
            </div>
          </div>

          {bumps.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold">
                We felt {bumps.length} sharp bumps. Report any?
              </p>
              {bumps.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-white/8 p-3.5 text-xs"
                >
                  <span className="font-mono tabular-nums">
                    {b.peakG.toFixed(1)} g · {b.speedKmh} km/h
                  </span>
                  <div className="flex gap-1.5">
                    <Link
                      href="/app/report"
                      className="rs-pressable inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--rs-orange)] px-3.5 font-bold text-[#142536]"
                    >
                      <Check className="h-3.5 w-3.5" /> Report
                    </Link>
                    <button
                      type="button"
                      onClick={() => setBumps((prev) => prev.filter((x) => x.id !== b.id))}
                      className="rs-pressable min-h-9 rounded-full bg-white/12 px-3 text-slate-200"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="rs-pressable min-h-13 flex-1 rounded-full bg-white text-sm font-bold text-[#111D2B]"
            >
              Done
            </button>
            <Link
              href="/app"
              className="rs-pressable flex min-h-13 flex-1 items-center justify-center rounded-full bg-white/12 text-sm font-semibold text-white"
            >
              Map
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const countdownPct =
    activeWarning && liveWarnDistM !== null
      ? Math.max(0, Math.min(100, (liveWarnDistM / Math.max(activeWarning.distanceM, 1)) * 100))
      : 0;

  return (
    <div className="relative flex h-dvh w-full flex-col bg-[#080E16] text-white overflow-hidden">
      {simulated && (
        <div className="bg-[var(--rs-orange)] pt-[env(safe-area-inset-top)] px-3 py-1.5 text-center text-xs font-bold text-[#142536]">
          Simulated location · Bengaluru demo track ({simSpeed}x)
        </div>
      )}

      {/* Full-bleed 3D heading-up map */}
      <div className="relative flex-1 min-h-0">
        <RoadMap
          center={riderPos}
          zoom={15.2}
          bearing={heading}
          pitch={56}
          styleVariant="dark"
          hazards={hazards}
          userLocation={{ ...riderPos, heading }}
          className="h-full w-full"
        />

        {/* Bike-mount spring-sliding warning card with live distance countdown */}
        <AnimatePresence>
          {activeWarning && (
            <motion.div
              key={activeWarning.id}
              role="status"
              aria-live="assertive"
              initial={{ y: -120, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              transition={SPRING_SHEET}
              className={`absolute inset-x-3 top-3 z-20 overflow-hidden rounded-3xl shadow-2xl border ${
                activeWarning.severity === 'critical'
                  ? 'border-red-400/70 bg-[#2a0a0d]/95'
                  : 'border-amber-400/70 bg-[#142536]/95'
              } backdrop-blur-xl`}
            >
              <div className="p-4 sm:p-5 flex items-center gap-4">
                <div
                  className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                    activeWarning.severity === 'critical' ? 'bg-red-600' : 'bg-amber-600'
                  }`}
                >
                  <span className="absolute inset-0 rounded-2xl bg-white/25 animate-ping" style={{ animationDuration: '1800ms' }} />
                  <svg width="30" height="30" viewBox="0 0 28 28" aria-hidden="true" className="relative text-white">
                    <CategoryGlyph category={activeWarning.primaryHazard.category} />
                  </svg>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className={carLayout ? 'font-display text-2xl font-bold leading-tight' : 'font-display text-xl font-bold leading-tight'}>
                    {activeWarning.spokenText}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5 text-[#F28C28]" />
                      <span className="capitalize">{activeWarning.severity}</span>
                    </span>
                    {lastBleHex && <span className="font-mono text-[10px]">BLE {lastBleHex}</span>}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-mono text-3xl font-bold tabular-nums leading-none text-white">
                    {liveWarnDistM ?? activeWarning.distanceM}
                  </p>
                  <p className="font-mono text-[11px] text-slate-300">metres</p>
                </div>
              </div>

              {/* Live countdown progress bar */}
              <div className="h-1.5 w-full bg-white/10">
                <motion.div
                  className="h-full bg-[var(--rs-orange)]"
                  initial={{ width: '100%' }}
                  animate={{ width: `${countdownPct}%` }}
                  transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* High-contrast bike-mount bottom cockpit (72px+ controls) */}
      <div className="bg-[#0a121c] border-t border-white/10 px-4 pt-4 pb-[max(env(safe-area-inset-bottom),20px)] space-y-3">
        <div className="flex items-end justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className={carLayout ? 'font-mono text-6xl font-bold tabular-nums leading-none' : 'font-mono text-5xl font-bold tabular-nums leading-none'}>
              {speedKmh}
            </span>
            <span className="text-sm font-medium text-slate-400">km/h</span>
          </div>
          <div className="text-right font-mono text-xs tabular-nums text-slate-400">
            <p>{(distanceM / 1000).toFixed(1)} km</p>
            <p>
              {warningsLog.length} {warningsLog.length === 1 ? 'alert' : 'alerts'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute voice warnings' : 'Mute voice warnings'}
            className="rs-pressable flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl bg-white/10 text-xs font-semibold text-white"
          >
            {muted ? <VolumeX className="h-6 w-6 text-slate-400" /> : <Volume2 className="h-6 w-6 text-[#F28C28]" />}
            <span>{muted ? 'Muted' : 'Voice ON'}</span>
          </button>

          <button
            type="button"
            onClick={endRide}
            className="rs-pressable col-span-2 flex min-h-[72px] items-center justify-center gap-2.5 rounded-2xl bg-red-600 text-lg font-bold text-white hover:bg-red-700"
          >
            <Square className="h-5 w-5 fill-current" />
            <span>End ride</span>
          </button>
        </div>
      </div>
    </div>
  );
}
