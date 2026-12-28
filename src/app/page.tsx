'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import {
  Building2,
  Car,
  CheckCircle2,
  Flag,
  MapPin,
  Radio,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { InstallAppButton } from '@/components/shared/InstallAppButton';
import { SignInCard } from '@/components/auth/SignInCard';
import { AsphaltShader } from '@/components/landing/AsphaltShader';

const SCENES = [
  {
    step: 'Scene 1',
    title: 'Report at Ramamurthy Nagar',
    detail: 'Stopped at a signal after rain, a rider snaps a photo and taps Waterlogged road. EXIF metadata is stripped on the phone and the ward is assigned automatically.',
    Icon: Flag,
  },
  {
    step: 'Scene 2',
    title: 'Community confirms it',
    detail: 'A second rider passing within 40 m reports the same stretch — it merges as a confirmation instead of duplicating pins.',
    Icon: MapPin,
  },
  {
    step: 'Scene 3',
    title: 'Next rider is warned ahead',
    detail: '“Waterlogged road ahead. Road surface may be uneven. Proceed carefully.” Played through voice, phone vibration, car speakers, or the clip-on helmet prototype.',
    Icon: Volume2,
  },
  {
    step: 'Scene 4',
    title: 'Fixed & rider-confirmed',
    detail: 'The ward engineer tracks the work order inside the demo portal; riders close the loop by confirming the road is actually fixed.',
    Icon: CheckCircle2,
  },
];

export default function WelcomePage() {
  const tBrand = useTranslations('brand');

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)] flex flex-col">
      {/* Top header */}
      <header className="sticky top-0 z-30 border-b border-[var(--rs-border)] bg-[var(--rs-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <Logo variant="compact" size="sm" className="sm:hidden shrink-0" />
          <Logo variant="full" size="md" className="hidden sm:inline-flex shrink-0" />
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LocaleToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main split welcome + sign-in hero */}
      <section className="relative overflow-hidden border-b border-[var(--rs-border)]">
        <AsphaltShader className="absolute inset-0 h-full w-full opacity-15 dark:opacity-55" />
        <div className="relative mx-auto flex w-full max-w-6xl flex-col justify-center px-4 py-10 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--rs-text)]">
                  {tBrand('tagline')}
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-[var(--rs-text-muted)]">
                  RoadSense is a community road-hazard reporting and early-warning platform for
                  Bengaluru two-wheeler riders and drivers. Report a pothole or waterlogged stretch
                  when stopped, confirm what others found, and hear calm spoken alerts before you
                  reach it.
                </p>
              </div>

              <ul className="space-y-3.5 max-w-lg">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[var(--rs-orange)]">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--rs-text)]">
                      Report in three taps when stopped
                    </p>
                    <p className="text-sm text-[var(--rs-text-muted)]">
                      Photo, GPS spot, and category. Duplicate reports merge automatically.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[var(--rs-orange)]">
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--rs-text)]">
                      Get warned eyes-on-the-road
                    </p>
                    <p className="text-sm text-[var(--rs-text-muted)]">
                      Spoken warnings in English or Kannada, phone vibration, car Bluetooth
                      speakers, or our clip-on helmet prototype.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[var(--rs-orange)]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--rs-text)]">
                      Track repairs to confirmation
                    </p>
                    <p className="text-sm text-[var(--rs-text-muted)]">
                      Ward engineers see reports in their jurisdiction; riders confirm when the road
                      is actually fixed.
                    </p>
                  </div>
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <InstallAppButton />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rs-text-muted)]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--rs-orange)]" aria-hidden="true" />
                  {tBrand('prototypeHelmet')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Suspense
                fallback={
                  <div className="h-[360px] rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] animate-pulse" />
                }
              >
                <SignInCard />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* Scroll story: Ramamurthy Nagar -> Koramangala */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">
            One commute, Ramamurthy Nagar to Koramangala
          </h2>
          <p className="text-sm text-[var(--rs-text-muted)]">
            How RoadSense turns a single stopped report into early foresight and verified repair.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SCENES.map(({ step, title, detail, Icon }) => (
            <li
              key={step}
              className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#B45309] dark:text-[#F59B42]">
                  {step}
                </span>
                <Icon className="h-4 w-4 text-[var(--rs-text-muted)]" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[var(--rs-text)]">{title}</h3>
              <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">{detail}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Three ways to be warned + For city teams */}
      <section className="border-t border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <div className="space-y-4">
            <h2 className="text-xl font-bold tracking-tight">Three ways to be warned</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Volume2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--rs-orange)]" />
                <p className="text-[var(--rs-text-muted)]">
                  <strong className="text-[var(--rs-text)]">Phone voice &amp; vibration:</strong> works
                  today while the screen stays on during Ride Mode.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Radio className="mt-0.5 h-5 w-5 shrink-0 text-[var(--rs-orange)]" />
                <p className="text-[var(--rs-text-muted)]">
                  <strong className="text-[var(--rs-text)]">Helmet module (prototype hardware):</strong>{' '}
                  planned clip-on BLE pod; testable now in the on-screen simulator.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Car className="mt-0.5 h-5 w-5 shrink-0 text-[var(--rs-orange)]" />
                <p className="text-[var(--rs-text-muted)]">
                  <strong className="text-[var(--rs-text)]">Car speakers:</strong> pair your phone
                  over Bluetooth as usual and spoken warnings play through the car audio.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-bg)] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[var(--rs-orange)]" />
              <h2 className="text-lg font-bold tracking-tight">For city teams</h2>
            </div>
            <p className="text-sm text-[var(--rs-text-muted)]">
              Ward engineers, division heads, and field crews get a scoped report queue, work order
              board, SLA escalation, and before/after proof workflow.
            </p>
            <p className="inline-flex rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 py-1 text-xs font-medium text-[var(--rs-text-muted)]">
              {tBrand('demoWorkspace')}
            </p>
          </div>
        </div>
      </section>

      {/* Honest where we are strip */}
      <section className="border-t border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-[var(--rs-text-muted)] sm:px-6">
          <span className="font-semibold text-[var(--rs-text)]">Where we are honestly:</span>
          <span>Web app &amp; PWA live locally</span>
          <span>Helmet module: prototype in development</span>
          <span>No official city corporation integration yet</span>
          <span>No fake AI damage detector</span>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-[var(--rs-text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>RoadSense · Bengaluru</span>
            <span>Map data © OpenStreetMap contributors</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-[var(--rs-text)] underline-offset-4 hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[var(--rs-text)] underline-offset-4 hover:underline">
              Terms
            </Link>
            <a
              href="https://github.com/Kushh-Santhosh/Roadsense"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--rs-text)] underline-offset-4 hover:underline"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
