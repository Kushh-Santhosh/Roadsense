'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Mail, MapPin, ShieldAlert, Volume2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { InstallAppButton } from '@/components/shared/InstallAppButton';

export default function WelcomePage() {
  const tBrand = useTranslations('brand');
  const tAuth = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setNotice('Email sign-in is wired in Phase 2b once Supabase Auth is connected.');
  };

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
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left column: Brand story */}
          <section className="lg:col-span-7 space-y-6">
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
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--rs-surface-muted)] text-[var(--rs-orange)]">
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
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--rs-surface-muted)] text-[var(--rs-orange)]">
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--rs-text)]">
                    Get warned eyes-on-the-road
                  </p>
                  <p className="text-sm text-[var(--rs-text-muted)]">
                    Spoken warnings in English or Kannada, phone vibration, car Bluetooth speakers,
                    or our clip-on helmet prototype.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--rs-surface-muted)] text-[var(--rs-orange)]">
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
          </section>

          {/* Right column: Sign-in card */}
          <section
            aria-label="Sign in"
            className="lg:col-span-5 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 shadow-[var(--rs-shadow-float)] sm:p-7"
          >
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold tracking-tight text-[var(--rs-text)]">
                {tAuth('signInTitle')}
              </h2>
              <p className="text-sm text-[var(--rs-text-muted)]">{tAuth('signInSubtitle')}</p>
            </div>

            <div className="mt-6 space-y-4">
              <button
                type="button"
                onClick={() =>
                  setNotice('Google sign-in activates after OAuth setup in Phase 2b.')
                }
                className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-4 text-sm font-semibold text-[var(--rs-text)] transition-colors duration-150 hover:bg-[var(--rs-surface-muted)]"
              >
                <span>{tAuth('continueGoogle')}</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-[var(--rs-border)]" />
                <span className="px-3 text-xs font-medium text-[var(--rs-text-muted)]">or</span>
                <div className="flex-1 border-t border-[var(--rs-border)]" />
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3">
                <label
                  htmlFor="welcome-email"
                  className="block text-sm font-medium text-[var(--rs-text)]"
                >
                  {tAuth('emailCode')}
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rs-text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="welcome-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={tAuth('emailPlaceholder')}
                    className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] pl-10 pr-4 text-sm text-[var(--rs-text)] placeholder:text-[var(--rs-text-muted)] focus:border-[var(--rs-orange)] focus:bg-[var(--rs-surface)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] transition-colors duration-150 hover:bg-[var(--rs-orange-hover)]"
                >
                  <span>{tAuth('sendCode')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {notice && (
                <p
                  role="status"
                  className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--rs-text-muted)]"
                >
                  {notice}
                </p>
              )}

              <p className="text-xs leading-relaxed text-[var(--rs-text-muted)]">
                City engineers and field contractors sign in using an invite link and an
                authenticator app.
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Honest footer */}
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
