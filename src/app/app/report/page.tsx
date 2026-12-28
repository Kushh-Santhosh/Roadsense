'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'motion/react';
import { Drawer } from 'vaul';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  LocateFixed,
  Send,
  WifiOff,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { BENGALURU_CENTER, getGeocoder, type LatLng } from '@/lib/geo';
import { processReportPhoto, validateImageFile } from '@/lib/media/photoPipeline';
import {
  flushOfflineReportQueue,
  getQueuedReports,
  submitOrQueueReport,
} from '@/lib/offline/reportQueue';
import { CategoryGlyph } from '@/components/map/HazardPin';
import { SPRING_DELIGHT, SPRING_SNAPPY } from '@/components/ui/MotionPrimitives';
import {
  HAZARD_CATEGORIES,
  MORE_CATEGORIES,
  PRIMARY_CATEGORIES,
  SEVERITY_HEX,
  type HazardCategory,
  type HazardSeverity,
  type SideOfRoad,
} from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full rs-skeleton" />,
});

const PASSENGER_OVERRIDE_KEY = 'roadsense_passenger_override_until';

export default function ReportHazardPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [overrideActive, setOverrideActive] = useState(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [pinDrawerOpen, setPinDrawerOpen] = useState(false);
  const [pin, setPin] = useState<LatLng>(BENGALURU_CENTER);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [address, setAddress] = useState('Bengaluru');

  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoMime, setPhotoMime] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [category, setCategory] = useState<HazardCategory>('pothole');
  const [severity, setSeverity] = useState<HazardSeverity>('critical');
  const [showMore, setShowMore] = useState(false);
  const [sideOfRoad, setSideOfRoad] = useState<SideOfRoad>('left');
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [resultKind, setResultKind] = useState<'sent' | 'merged' | 'queued' | null>(null);
  const [queuedCount, setQueuedCount] = useState(0);

  // Stop live camera tracks cleanly
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  // Start rear camera viewfinder on step 1
  useEffect(() => {
    if (step !== 1) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }
    let cancelled = false;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
          setCameraReady(true);
        })
        .catch(() => {
          setCameraReady(false);
        });
    }
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [step]);

  useEffect(() => {
    getQueuedReports().then((q) => setQueuedCount(q.length));
    const savedUntil = Number(window.localStorage.getItem(PASSENGER_OVERRIDE_KEY) || '0');
    if (savedUntil > Date.now()) {
      Promise.resolve().then(() => setOverrideActive(true));
    }

    const handleOnline = async () => {
      const sent = await flushOfflineReportQueue();
      if (sent > 0) {
        toast.success(`Sent ${sent} queued ${sent === 1 ? 'report' : 'reports'}.`);
        getQueuedReports().then((q) => setQueuedCount(q.length));
      }
    };
    window.addEventListener('online', handleOnline);

    if (navigator.geolocation) {
      Promise.resolve().then(() => setLocating(true));
      const timer = window.setTimeout(() => setLocating(false), 8000);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          window.clearTimeout(timer);
          const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setPin(next);
          setAccuracyM(Math.round(pos.coords.accuracy));
          setSpeedKmh(pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0);
          setLocating(false);
          try {
            const place = await getGeocoder().reverse(next);
            if (place) setAddress(place.name);
          } catch {
            // keep default
          }
        },
        () => {
          window.clearTimeout(timer);
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 7500 },
      );
    }
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setStep(2);
      return;
    }
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            setPhotoBlob(blob);
            setPhotoMime('image/webp');
            setPhotoPreviewUrl(URL.createObjectURL(blob));
          }
          stopCamera();
          setStep(2);
        },
        'image/webp',
        0.82,
      );
    } else {
      stopCamera();
      setStep(2);
    }
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const vErr = validateImageFile(file);
    if (vErr) {
      setPhotoError(vErr);
      return;
    }
    try {
      const processed = await processReportPhoto(file);
      setPhotoBlob(processed.blob);
      setPhotoMime(processed.mimeType);
      setPhotoPreviewUrl(URL.createObjectURL(processed.blob));
      stopCamera();
      setStep(2);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not process image.');
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const clientReportId = crypto.randomUUID();
      const outcome = await submitOrQueueReport({
        clientReportId,
        lat: pin.lat,
        lng: pin.lng,
        accuracyM,
        category,
        severity,
        address,
        landmark: null,
        sideOfRoad,
        note: note.trim() || null,
        photoBlob,
        photoMime,
        createdAt: new Date().toISOString(),
      });
      if (outcome.status === 'queued') {
        setResultKind('queued');
        setQueuedCount((n) => n + 1);
      } else if (outcome.merged) {
        setResultKind('merged');
      } else {
        setResultKind('sent');
      }
      setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  const isMovingBlocked = speedKmh > 10 && !overrideActive;

  if (isMovingBlocked) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#080E16] p-6 text-white">
        <div className="w-full max-w-sm space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-600/20 text-red-400">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold tracking-tight">Pull over first</h1>
            <p className="text-sm text-slate-300">
              Reporting is only for when you&apos;re stopped ({speedKmh} km/h detected).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              window.localStorage.setItem(
                PASSENGER_OVERRIDE_KEY,
                String(Date.now() + 30 * 60 * 1000),
              );
              setOverrideActive(true);
            }}
            className="rs-pressable min-h-13 w-full rounded-full bg-white text-sm font-bold text-[#111D2B]"
          >
            I&apos;m a passenger or walking
          </button>
          <Link href="/app" className="block text-sm font-medium text-slate-400">
            Back to map
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh w-full bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <AnimatePresence mode="wait">
        {/* TAP 1: Full-screen dark camera viewfinder */}
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="relative flex h-dvh w-full flex-col justify-between bg-[#080E16] text-white overflow-hidden"
          >
            {/* Live camera feed */}
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                cameraReady ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Fallback dark viewfinder when camera isn't active */}
            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
                <div className="relative flex h-44 w-44 items-center justify-center rounded-3xl border border-white/15 bg-white/5">
                  <Camera className="h-12 w-12 text-[#F28C28]" strokeWidth={1.6} />
                  <span className="absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-white/40 rounded-tl-md" />
                  <span className="absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-white/40 rounded-tr-md" />
                  <span className="absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-white/40 rounded-bl-md" />
                  <span className="absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-white/40 rounded-br-md" />
                </div>
                <p className="mt-5 font-display text-xl font-semibold text-white">Frame the hazard</p>
                <p className="mt-1.5 max-w-xs text-xs text-slate-300">
                  Photo is compressed and stripped of EXIF GPS on your phone. Or skip photo and drop
                  the pin directly.
                </p>
                <label className="rs-pressable mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#1C2836] border border-white/15 px-5 text-sm font-semibold text-white hover:bg-[#243447]">
                  <ImageIcon className="h-4 w-4" />
                  <span>Choose photo or open camera</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoFile}
                    className="sr-only"
                  />
                </label>
                {photoError && <p className="mt-2 text-xs text-red-400">{photoError}</p>}
              </div>
            )}

            {/* Floating top bar */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-safe">
              <Link
                href="/app"
                aria-label="Close report camera"
                className="rs-pressable inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/45 backdrop-blur-xl text-white"
              >
                <X className="h-5 w-5" />
              </Link>

              <button
                type="button"
                onClick={() => setPinDrawerOpen(true)}
                className="rs-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-black/45 backdrop-blur-xl px-4 text-xs font-medium text-white max-w-[60%]"
              >
                <LocateFixed className="h-3.5 w-3.5 shrink-0 text-[#F28C28]" />
                <span className="truncate">
                  {locating
                    ? 'Locking GPS…'
                    : `${address}${accuracyM ? ` · ±${accuracyM}m` : ''}`}
                </span>
              </button>

              <div
                className="flex items-center gap-1 pr-1"
                role="progressbar"
                aria-label="Report step"
                aria-valuenow={1}
                aria-valuemin={1}
                aria-valuemax={3}
              >
                <span className="h-1.5 w-5 rounded-full bg-[#F28C28]" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/35" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/35" />
              </div>
            </div>

            {queuedCount > 0 && (
              <div className="relative z-10 mx-auto mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-medium text-amber-200">
                <WifiOff className="h-3 w-3" /> {queuedCount} offline queued
              </div>
            )}

            {/* Floating bottom thumb shutter zone */}
            <div className="relative z-10 flex items-center justify-around px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-6 bg-gradient-to-t from-black/75 via-black/35 to-transparent">
              <label className="rs-pressable flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white/15 backdrop-blur-xl text-white">
                <ImageIcon className="h-5 w-5" />
                <span className="sr-only">Upload from gallery</span>
                <input type="file" accept="image/*" onChange={handlePhotoFile} className="sr-only" />
              </label>

              {/* Apple Camera-style tactile shutter */}
              <button
                type="button"
                aria-label="Capture photo and continue"
                onClick={cameraReady ? captureFromVideo : () => setStep(2)}
                className="rs-pressable flex h-[78px] w-[78px] items-center justify-center rounded-full border-[4px] border-white p-1"
              >
                <span className="h-full w-full rounded-full bg-white" />
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="rs-pressable min-h-11 rounded-full bg-white/15 backdrop-blur-xl px-4 text-xs font-semibold text-white"
              >
                Choose category
              </button>
            </div>
          </motion.div>
        )}

        {/* TAP 2: Big one-handed hazard icon tiles */}
        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={SPRING_SNAPPY}
            className="flex min-h-dvh flex-col bg-[var(--rs-bg)]"
          >
            <header className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-[var(--rs-bg)]/95 backdrop-blur-xl px-4 pt-safe pb-3 border-b border-[var(--rs-border)]">
              <button
                type="button"
                onClick={() => setStep(1)}
                aria-label="Back to camera"
                className="rs-pressable inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rs-surface-muted)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="font-display text-lg font-bold tracking-tight">What did you spot?</h1>
              <div
                className="flex items-center gap-1 pr-1"
                role="progressbar"
                aria-label="Report step"
                aria-valuenow={2}
                aria-valuemin={1}
                aria-valuemax={3}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--rs-orange)]" />
                <span className="h-1.5 w-5 rounded-full bg-[var(--rs-orange)]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--rs-border-strong)]" />
              </div>
            </header>

            <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-5 px-4 py-5 pb-32">
              {/* Compact location + optional thumbnail strip */}
              <button
                type="button"
                onClick={() => setPinDrawerOpen(true)}
                className="rs-pressable flex items-center gap-3 rounded-2xl bg-[var(--rs-surface)] border border-[var(--rs-border)] p-3 text-left"
              >
                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt="Captured hazard"
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--rs-surface-muted)] text-[var(--rs-orange-ink)]">
                    <LocateFixed className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{address}</p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--rs-text-muted)]">
                    {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)} · Tap to adjust pin
                  </p>
                </div>
              </button>

              {/* Hick's Law: 6 big crafted icon tiles */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PRIMARY_CATEGORIES.map((c) => {
                  const selected = category === c.id;
                  const hex = SEVERITY_HEX[c.defaultSeverity];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCategory(c.id);
                        setSeverity(c.defaultSeverity);
                      }}
                      className={`rs-pressable flex min-h-[112px] flex-col items-start justify-between rounded-2xl p-4 text-left border transition-colors ${
                        selected
                          ? 'border-[var(--rs-orange)] bg-[var(--rs-surface)] shadow-[var(--rs-shadow-pill)]'
                          : 'border-[var(--rs-border)] bg-[var(--rs-surface)] hover:bg-[var(--rs-surface-muted)]/60'
                      }`}
                    >
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: selected ? hex : '#142536' }}
                      >
                        <svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
                          <CategoryGlyph category={c.id} />
                        </svg>
                      </span>
                      <span className="text-sm font-bold leading-tight text-[var(--rs-text)]">
                        {c.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* More disclosure */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  className="rs-pressable inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[var(--rs-text-muted)]"
                >
                  <span>More categories</span>
                  {showMore ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {showMore && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {MORE_CATEGORIES.map((c) => {
                      const active = category === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setCategory(c.id);
                            setSeverity(c.defaultSeverity);
                          }}
                          className={`rs-pressable min-h-12 rounded-xl border px-3.5 text-left text-sm font-medium ${
                            active
                              ? 'border-[var(--rs-orange)] bg-[var(--rs-surface)] text-[var(--rs-text)]'
                              : 'border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-text-muted)]'
                          }`}
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Road side segmented pills */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--rs-text-muted)]">Side of road</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {([
                    { v: 'left', l: 'Left' },
                    { v: 'center', l: 'Middle' },
                    { v: 'right', l: 'Right' },
                    { v: 'full_width', l: 'Full' },
                  ] as const).map((s) => (
                    <button
                      key={s.v}
                      type="button"
                      onClick={() => setSideOfRoad(s.v)}
                      className={`rs-pressable min-h-11 rounded-full text-xs font-semibold ${
                        sideOfRoad === s.v
                          ? 'bg-[var(--rs-navy)] text-white dark:bg-[#F8FAFC] dark:text-[#111D2B]'
                          : 'bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)]'
                      }`}
                    >
                      {s.l}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={140}
                placeholder="Optional note (e.g. hidden after bend)"
                aria-label="Optional note"
                className="min-h-12 w-full rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-4 text-base md:text-sm focus:border-[var(--rs-orange)] focus:outline-none"
              />
            </div>

            {/* Sticky bottom thumb CTA */}
            <div className="fixed inset-x-0 bottom-0 z-20 bg-[var(--rs-bg)]/90 backdrop-blur-xl border-t border-[var(--rs-border)] px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
              <div className="mx-auto max-w-lg">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="rs-pressable flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[var(--rs-orange)] text-base font-bold text-[#142536] shadow-[var(--rs-shadow-pill)] hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Sending…' : 'Send report'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAP 3: Satisfying spring confirmation */}
        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex min-h-dvh flex-col items-center justify-center px-6 text-center bg-[var(--rs-bg)]"
          >
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING_DELIGHT}
              className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            >
              <motion.span
                initial={{ scale: 0.85, opacity: 0.6 }}
                animate={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
                className="absolute inset-0 rounded-full border-2 border-emerald-500/50"
              />
              <Check className="h-11 w-11" strokeWidth={2.8} />
            </motion.div>

            <h1 className="mt-6 font-display text-3xl font-bold tracking-tight">
              {resultKind === 'merged'
                ? 'Confirmation added'
                : resultKind === 'queued'
                  ? 'Waiting to send'
                  : 'Reported'}
            </h1>
            <p className="mt-2 max-w-sm text-sm text-[var(--rs-text-muted)]">
              {resultKind === 'merged'
                ? 'Someone already reported this nearby. We added your confirmation so riders see it is fresh.'
                : resultKind === 'queued'
                  ? 'You appear offline. Saved safely on your device and will send automatically when back online.'
                  : `${HAZARD_CATEGORIES[category]?.label ?? 'Hazard'} logged at ${address}. Riders approaching this spot will be warned.`}
            </p>

            <div className="mt-8 flex w-full max-w-xs flex-col gap-2.5">
              <button
                type="button"
                onClick={() => router.push('/app')}
                className="rs-pressable min-h-13 w-full rounded-full bg-[var(--rs-orange)] text-sm font-bold text-[#142536]"
              >
                Back to map
              </button>
              <button
                type="button"
                onClick={() => router.push('/app/reports')}
                className="rs-pressable min-h-12 w-full rounded-full bg-[var(--rs-surface-muted)] text-sm font-semibold text-[var(--rs-text)]"
              >
                Track progress
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Adjust Pin Vaul Drawer */}
      <Drawer.Root open={pinDrawerOpen} onOpenChange={setPinDrawerOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-black/45" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-[28px] bg-[var(--rs-surface)] p-4 pb-safe shadow-[var(--rs-shadow-sheet)]">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--rs-border-strong)]" />
            <Drawer.Title className="font-display text-lg font-bold mb-2">
              Drag pin to exact spot
            </Drawer.Title>
            <div className="h-64 overflow-hidden rounded-2xl">
              <RoadMap
                center={pin}
                zoom={16}
                draggablePin={pin}
                onDragPin={(next) => setPin(next)}
                onMapClick={(next) => setPin(next)}
                className="h-full w-full"
              />
            </div>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Road or landmark"
              className="mt-3 min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 text-base md:text-sm"
            />
            <button
              type="button"
              onClick={() => setPinDrawerOpen(false)}
              className="rs-pressable mt-3 min-h-12 w-full rounded-full bg-[var(--rs-navy)] text-sm font-semibold text-white"
            >
              Confirm spot
            </button>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
