'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Building2,
  Car,
  Check,
  CheckCircle2,
  Radio,
  ShieldAlert,
  ThumbsUp,
  Volume2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { InstallAppButton } from '@/components/shared/InstallAppButton';
import { SignInCard } from '@/components/auth/SignInCard';
import { AsphaltShader } from '@/components/landing/AsphaltShader';
import { PhoneMockupHero } from '@/components/landing/PhoneMockupHero';
import { CategoryGlyph } from '@/components/map/HazardPin';

export default function WelcomePage() {
  const tBrand = useTranslations('brand');

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)] flex flex-col">
      {/* Slim translucent top bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--rs-border)] bg-[var(--rs-surface)]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Logo variant="compact" size="sm" className="sm:hidden shrink-0" />
          <Logo variant="full" size="md" className="hidden sm:inline-flex shrink-0" />
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LocaleToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero: Asymmetric editorial headline + Sign-In + live iPhone 16 Pro preview */}
      <section className="relative overflow-hidden border-b border-[var(--rs-border)] min-h-[calc(100svh-64px)] flex items-center">
        <AsphaltShader className="absolute inset-0 h-full w-full opacity-12 dark:opacity-50" />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-10">
            {/* Left column: display headline + SignInCard */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3.5 max-w-xl">
                <h1 className="font-display text-[clamp(2.35rem,4.6vw,3.85rem)] font-bold leading-[1.03] tracking-[-0.032em] text-[var(--rs-text)]">
                  {tBrand('tagline')}
                </h1>
                <p className="text-[15px] leading-relaxed text-[var(--rs-text-secondary)]">
                  Community road-hazard alerts for Bengaluru two-wheeler riders and drivers. Report
                  a pothole or waterlogged stretch when stopped, hear calm warnings ahead, and track
                  repairs until riders confirm the road is fixed.
                </p>
              </div>

              <div className="max-w-md">
                <Suspense
                  fallback={<div className="h-[340px] rounded-2xl rs-skeleton" />}
                >
                  <SignInCard />
                </Suspense>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <InstallAppButton />
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rs-text-muted)]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--rs-orange-ink)]" aria-hidden="true" />
                  {tBrand('prototypeHelmet')}
                </span>
              </div>
            </div>

            {/* Right column: real app live inside iPhone 16 Pro frame */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <PhoneMockupHero />
            </div>
          </div>
        </div>
      </section>

      {/* Alternating editorial scroll story: real mini-UI artifacts instead of generic boxes */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24 space-y-20">
        <div className="max-w-xl space-y-2">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.028em] leading-[1.1]">
            One commute, Ramamurthy Nagar to Koramangala
          </h2>
          <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
            A single stopped report moves through verification, live early warning, and repair
            confirmation.
          </p>
        </div>

        {/* Row 1: Report artifact */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-5 space-y-2.5">
            <h3 className="font-display text-2xl font-bold tracking-tight">
              Three taps, only when stopped
            </h3>
            <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
              After rain, a rider pauses at a signal, captures a photo, and picks Waterlogged road.
              EXIF GPS metadata is stripped on the phone and PostGIS routes the report to the ward
              automatically.
            </p>
          </div>
          <div className="md:col-span-7 md:pl-8">
            <div className="flex flex-wrap gap-2.5 rounded-3xl bg-[var(--rs-surface)] border border-[var(--rs-border)] p-5">
              {([
                { id: 'pothole', label: 'Pothole', color: '#DC2626', active: false },
                { id: 'waterlogged_road', label: 'Waterlogged', color: '#D97706', active: true },
                { id: 'open_drain', label: 'Open drain', color: '#DC2626', active: false },
              ] as const).map((t) => (
                <div
                  key={t.id}
                  className={`flex flex-1 min-w-[120px] flex-col gap-3 rounded-2xl p-3.5 border ${
                    t.active
                      ? 'border-[var(--rs-orange)] bg-[var(--rs-bg)] shadow-[var(--rs-shadow-pill)]'
                      : 'border-[var(--rs-border)] bg-[var(--rs-bg)]/50'
                  }`}
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: t.active ? t.color : '#142536' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 28 28" aria-hidden="true">
                      <CategoryGlyph category={t.id} />
                    </svg>
                  </span>
                  <span className="text-xs font-bold">{t.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Community confirm + duplicate merge */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7 md:order-1 md:pr-8 order-2">
            <div className="rounded-3xl bg-[var(--rs-surface)] border border-[var(--rs-border)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-base font-bold">Waterlogged road</p>
                  <p className="text-xs text-[var(--rs-text-muted)]">
                    Kasturi Nagar Underpass · merged within 40 m
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-200">
                  Community confirmed
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rs-navy)] px-3.5 py-2 font-semibold text-white">
                  <ThumbsUp className="h-3.5 w-3.5 text-[#F28C28]" /> Still there · 4
                </span>
                <span className="font-mono text-[11px] text-[var(--rs-text-muted)]">
                  Freshness window: 24h
                </span>
              </div>
            </div>
          </div>
          <div className="md:col-span-5 md:order-2 order-1 space-y-2.5">
            <h3 className="font-display text-2xl font-bold tracking-tight">
              Duplicates merge into proof
            </h3>
            <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
              A second report within 25 m (40 m for waterlogging) strengthens the existing hazard
              instead of cluttering the map. Waterlogged stretches expire after 24 hours without
              fresh confirmation — stale never means fixed.
            </p>
          </div>
        </div>

        {/* Row 3: Live Ride Mode warning card artifact */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-5 space-y-2.5">
            <h3 className="font-display text-2xl font-bold tracking-tight">
              Warned before you swerve
            </h3>
            <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
              Approaching riders get calm voice cues in English or Kannada, phone vibration, car
              Bluetooth speaker alerts, or an 8-byte pulse sent to our prototype helmet pod.
            </p>
          </div>
          <div className="md:col-span-7 md:pl-8">
            <div className="overflow-hidden rounded-3xl bg-[#0F1926] border border-white/10 text-white shadow-[var(--rs-shadow-float)]">
              <div className="flex items-center gap-4 p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-600 text-white">
                  <AlertTriangle className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-bold leading-snug">
                    Waterlogged road ahead. Road surface may be uneven. Proceed carefully.
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-slate-400">
                    BLE 01 01 02 02 C8 00 02 04
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-2xl font-bold tabular-nums">200</p>
                  <p className="font-mono text-[10px] text-slate-400">metres</p>
                </div>
              </div>
              <div className="h-1.5 w-full bg-white/10">
                <div className="h-full w-2/3 bg-[#F28C28]" />
              </div>
            </div>
          </div>
        </div>

        {/* Row 4: Repair confirmation loop */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7 md:order-1 md:pr-8 order-2">
            <div className="rounded-3xl bg-[var(--rs-surface)] border border-[var(--rs-border)] p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Koramangala Ward 151 · Demo</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                  <Check className="h-3 w-3" /> Repair done
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 pt-1">
                {['Reported', 'Confirmed', 'Assigned', 'Fixed', 'Verified'].map((s, idx) => (
                  <div key={s} className="space-y-1">
                    <div
                      className={`h-1.5 rounded-full ${
                        idx < 4 ? 'bg-[var(--rs-orange)]' : 'bg-[var(--rs-surface-muted)]'
                      }`}
                    />
                    <p className="text-[10px] text-[var(--rs-text-muted)]">{s}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="md:col-span-5 md:order-2 order-1 space-y-2.5">
            <h3 className="font-display text-2xl font-bold tracking-tight">
              Fixed only when riders say so
            </h3>
            <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
              Work orders move through ward-scoped queues with automatic SLA escalation. If a rider
              votes &ldquo;Still there&rdquo; after a repair is submitted, the work order reopens.
            </p>
          </div>
        </div>
      </section>

      {/* Three ways to be warned — clean hairline split, not identical cards */}
      <section className="border-t border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Three ways to be warned
            </h2>
            <div className="divide-y divide-[var(--rs-border)]">
              <div className="py-4 flex items-start gap-3.5">
                <Volume2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--rs-orange-ink)]" />
                <div>
                  <p className="text-sm font-semibold">Phone voice &amp; vibration</p>
                  <p className="text-sm text-[var(--rs-text-muted)]">
                    Works today while the screen stays on during Ride Mode.
                  </p>
                </div>
              </div>
              <div className="py-4 flex items-start gap-3.5">
                <Radio className="mt-0.5 h-5 w-5 shrink-0 text-[var(--rs-orange-ink)]" />
                <div>
                  <p className="text-sm font-semibold">Clip-on helmet module (prototype hardware)</p>
                  <p className="text-sm text-[var(--rs-text-muted)]">
                    Removable BLE pod with no shell drilling; testable now inside our simulator.
                  </p>
                </div>
              </div>
              <div className="py-4 flex items-start gap-3.5">
                <Car className="mt-0.5 h-5 w-5 shrink-0 text-[var(--rs-orange-ink)]" />
                <div>
                  <p className="text-sm font-semibold">Car Bluetooth speakers</p>
                  <p className="text-sm text-[var(--rs-text-muted)]">
                    Pair your phone normally and spoken alerts play through the car audio.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl bg-[var(--rs-bg)] border border-[var(--rs-border)] p-6 space-y-4">
            <div className="space-y-3">
              <Building2 className="h-5 w-5 text-[var(--rs-orange-ink)]" />
              <h2 className="font-display text-xl font-bold tracking-tight">For city teams</h2>
              <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
                Assistant Engineers, Executive Engineers, and field crews get a ward-scoped report
                queue, Kanban work orders, SLA clocks, and analytics.
              </p>
            </div>
            <p className="text-xs font-medium text-[var(--rs-text-muted)] flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--rs-orange-ink)] shrink-0" />
              {tBrand('demoWorkspace')}
            </p>
          </div>
        </div>
      </section>

      {/* Honest status bar */}
      <section className="border-t border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-xs text-[var(--rs-text-muted)] sm:px-6">
          <span className="font-semibold text-[var(--rs-text)]">Honest status</span>
          <span>Web app &amp; PWA working today</span>
          <span>Helmet module: prototype in development</span>
          <span>No official city integration yet</span>
          <span>No fake AI damage claims</span>
        </div>
      </section>

      {/* Minimal footer */}
      <footer className="border-t border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-[var(--rs-text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>RoadSense · Bengaluru · Map data © OpenStreetMap contributors</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-[var(--rs-text)]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[var(--rs-text)]">
              Terms
            </Link>
            <a
              href="https://github.com/Kushh-Santhosh/Roadsense"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--rs-text)]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
