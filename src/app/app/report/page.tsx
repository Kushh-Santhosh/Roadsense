'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LocateFixed,
  Send,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { BENGALURU_CENTER, getGeocoder, type LatLng } from '@/lib/geo';
import { processReportPhoto, validateImageFile } from '@/lib/media/photoPipeline';
import {
  flushOfflineReportQueue,
  getQueuedReports,
  submitOrQueueReport,
} from '@/lib/offline/reportQueue';
import {
  HAZARD_CATEGORIES,
  MORE_CATEGORIES,
  PRIMARY_CATEGORIES,
  type HazardCategory,
  type HazardSeverity,
  type SideOfRoad,
} from '@/types/roadsense';

const RoadMap = dynamic(() => import('@/components/map/RoadMap').then((m) => m.RoadMap), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[var(--rs-surface-muted)] animate-pulse" />,
});

const PASSENGER_OVERRIDE_KEY = 'roadsense_passenger_override_until';

export default function ReportHazardPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [overrideActive, setOverrideActive] = useState(false);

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
            if (place) setAddress(place.name + (place.address ? `, ${place.address}` : ''));
          } catch {
            // Keep default address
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

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not process image.');
    }
  };

  const handleCategorySelect = (next: HazardCategory) => {
    setCategory(next);
    setSeverity(HAZARD_CATEGORIES[next].defaultSeverity);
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
        toast.info('Saved offline — waiting to send when you are back online.');
      } else if (outcome.merged) {
        setResultKind('merged');
        toast.success('Someone already reported this. We added your confirmation.');
      } else {
        setResultKind('sent');
        toast.success('Reported. Riders near you will be warned.');
      }
      setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  const isMovingBlocked = speedKmh > 10 && !overrideActive;

  return (
    <div className="mx-auto max-w-xl px-4 py-6 space-y-5">
      {/* Header + Goal-gradient step progress */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight">Report a hazard</h1>
          <span className="font-mono text-xs text-[var(--rs-text-muted)]">Step {step}/3</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--rs-surface-muted)]">
          <div
            className="h-full rounded-full bg-[var(--rs-orange)] transition-[width] duration-200"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
        {queuedCount > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>{queuedCount} offline report(s) waiting to send automatically.</span>
          </div>
        )}
      </div>

      {/* Moving safety guard (>10 km/h) */}
      {isMovingBlocked ? (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-6 space-y-4 dark:border-red-900 dark:bg-red-950/50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <h2 className="text-base font-bold text-red-900 dark:text-red-100">
                Pull over first.
              </h2>
              <p className="mt-1 text-sm text-red-800 dark:text-red-200">
                Reporting is only for when you&apos;re stopped ({speedKmh} km/h detected).
              </p>
            </div>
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
            className="min-h-12 w-full rounded-xl border border-red-300 bg-white px-4 text-sm font-semibold text-red-900 hover:bg-red-100 dark:border-red-800 dark:bg-red-900/40 dark:text-red-100"
          >
            I&apos;m a passenger or walking
          </button>
        </div>
      ) : step === 1 ? (
        <div className="space-y-4">
          {/* Camera capture */}
          <label className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 text-center hover:border-[var(--rs-orange)]">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoChange}
              className="sr-only"
            />
            {photoPreviewUrl ? (
              <img
                src={photoPreviewUrl}
                alt="Hazard preview"
                className="max-h-48 w-full rounded-xl object-cover"
              />
            ) : (
              <>
                <Camera className="h-8 w-8 text-[var(--rs-orange)]" />
                <span className="text-sm font-semibold text-[var(--rs-text)]">
                  Take a photo (optional)
                </span>
                <span className="text-xs text-[var(--rs-text-muted)]">
                  Any size accepted · resized &amp; EXIF metadata stripped on device
                </span>
              </>
            )}
          </label>
          {photoError && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {photoError}
            </p>
          )}

          {/* Mini-map with draggable pin */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--rs-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <LocateFixed className="h-3.5 w-3.5 text-[var(--rs-orange)]" />
                {locating
                  ? 'Hold on, finding your exact spot…'
                  : accuracyM !== null && accuracyM > 30
                    ? `Accuracy ~${accuracyM} m · drag pin to adjust`
                    : 'Drag pin if needed'}
              </span>
              <span className="font-mono tabular-nums">
                {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
              </span>
            </div>
            <div className="h-56 overflow-hidden rounded-2xl border border-[var(--rs-border)]">
              <RoadMap
                center={pin}
                zoom={15}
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
              aria-label="Road or landmark"
              className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3.5 text-sm text-[var(--rs-text)] focus:border-[var(--rs-orange)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setStep(2)}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
          >
            Choose category
          </button>
        </div>
      ) : step === 2 ? (
        <div className="space-y-5">
          {/* Hick's law: 6 big primary hazard tiles */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {PRIMARY_CATEGORIES.map((c) => {
              const selected = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCategorySelect(c.id)}
                  className={`flex min-h-[76px] flex-col items-start justify-center rounded-2xl border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)]/15 text-[var(--rs-text)]'
                      : 'border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-text-muted)] hover:border-[var(--rs-text-muted)]'
                  }`}
                >
                  <span className="text-sm font-bold text-[var(--rs-text)]">{c.label}</span>
                  <span className="text-[11px] capitalize text-[var(--rs-text-muted)]">
                    Default: {c.defaultSeverity}
                  </span>
                </button>
              );
            })}
          </div>

          {/* More categories disclosure */}
          <div>
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
            >
              <span>More categories</span>
              {showMore ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showMore && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MORE_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCategorySelect(c.id)}
                    className={`min-h-12 rounded-xl border px-3 text-left text-sm font-medium ${
                      category === c.id
                        ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)]/15 text-[var(--rs-text)]'
                        : 'border-[var(--rs-border)] bg-[var(--rs-surface)] text-[var(--rs-text-muted)]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Severity & road side */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="report-severity" className="block text-xs font-semibold text-[var(--rs-text-muted)]">
                Severity
              </label>
              <select
                id="report-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as HazardSeverity)}
                className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 text-sm"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="moderate">Moderate</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="report-side" className="block text-xs font-semibold text-[var(--rs-text-muted)]">
                Which side?
              </label>
              <select
                id="report-side"
                value={sideOfRoad}
                onChange={(e) => setSideOfRoad(e.target.value as SideOfRoad)}
                className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 text-sm"
              >
                <option value="left">Left side</option>
                <option value="center">Middle lane</option>
                <option value="right">Right side</option>
                <option value="full_width">Full width</option>
              </select>
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={140}
            placeholder="Optional one-line note (e.g. hidden after turn)"
            aria-label="Optional note"
            className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3.5 text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-12 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] text-sm font-semibold text-[var(--rs-text)]"
            >
              Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Sending…' : 'Send report'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold">
            {resultKind === 'merged'
              ? 'Confirmation added'
              : resultKind === 'queued'
                ? 'Waiting to send'
                : 'Reported'}
          </h2>
          <p className="text-sm text-[var(--rs-text-muted)]">
            {resultKind === 'merged'
              ? 'Someone already reported this nearby. We added your confirmation so riders see it is fresh.'
              : resultKind === 'queued'
                ? 'You appear offline. This report is safely saved on your device and will send automatically when connected.'
                : 'Riders approaching this spot will be warned ahead of time.'}
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push('/app')}
              className="min-h-12 rounded-xl border border-[var(--rs-border)] text-sm font-semibold"
            >
              Back to map
            </button>
            <button
              type="button"
              onClick={() => router.push('/app/reports')}
              className="min-h-12 rounded-xl bg-[var(--rs-navy)] text-sm font-semibold text-white"
            >
              Track progress
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
