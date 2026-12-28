'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Bell, Camera, Compass, MapPin, Shield } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAppLocale } from '@/components/providers/AppProviders';

const AREAS = [
  'Koramangala',
  'Indiranagar',
  'HSR Layout',
  'Whitefield',
  'Marathahalli',
  'Ramamurthy Nagar',
  'Hebbal',
  'Yelahanka',
  'Malleshwaram',
  'Jayanagar',
  'Basavanagudi',
  'Rajajinagar',
];

export default function OnboardingPage() {
  const router = useRouter();
  const { locale, setLocale } = useAppLocale();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState('');
  const [homeArea, setHomeArea] = useState('Koramangala');
  const [saving, setSaving] = useState(false);

  const completeOnboarding = async (skipExtras = false) => {
    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('profiles')
          .update({
            display_name: displayName.trim() || 'RoadSense Rider',
            home_area: skipExtras ? null : homeArea,
            language: locale,
            onboarding_completed: true,
          })
          .eq('id', user.id);
      }
      router.push('/app');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-76px)] md:min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 space-y-6 shadow-[var(--rs-shadow-float)]">
        {/* Goal-gradient progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--rs-text-muted)]">
            <span>Step {step} of 3</span>
            {step > 1 && (
              <button
                type="button"
                onClick={() => completeOnboarding(true)}
                className="hover:text-[var(--rs-text)] underline underline-offset-4"
              >
                Skip to map
              </button>
            )}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--rs-surface-muted)]">
            <div
              className="h-full rounded-full bg-[var(--rs-orange)] transition-[width] duration-200"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight">What should we call you?</h1>
              <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
                Other riders never see your name or email on public hazard pins — reports show as
                &ldquo;A rider&rdquo;.
              </p>
            </div>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Asha, Karthik"
              className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 text-sm text-[var(--rs-text)] focus:border-[var(--rs-orange)] focus:bg-[var(--rs-surface)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setStep(2)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-xl font-bold tracking-tight">Your home area &amp; language</h1>
              <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
                We center your map here and speak warnings in your preferred language when your
                device supports it.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`min-h-12 rounded-xl border text-sm font-semibold ${
                  locale === 'en'
                    ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)]/15 text-[var(--rs-text)]'
                    : 'border-[var(--rs-border)] bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLocale('kn')}
                className={`min-h-12 rounded-xl border text-sm font-semibold ${
                  locale === 'kn'
                    ? 'border-[var(--rs-orange)] bg-[var(--rs-orange)]/15 text-[var(--rs-text)]'
                    : 'border-[var(--rs-border)] bg-[var(--rs-surface-muted)] text-[var(--rs-text-muted)]'
                }`}
              >
                ಕನ್ನಡ (Kannada)
              </button>
            </div>

            <div>
              <label htmlFor="home-area-select" className="block text-sm font-medium mb-1.5">
                Home area in Bengaluru
              </label>
              <select
                id="home-area-select"
                value={homeArea}
                onChange={(e) => setHomeArea(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 text-sm text-[var(--rs-text)] focus:border-[var(--rs-orange)] focus:outline-none"
              >
                {AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight">Permissions, only when needed</h1>
              <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
                We never ask upfront. Here is what RoadSense requests when you use each feature:
              </p>
            </div>

            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rs-orange)]" />
                <span>
                  <strong className="font-semibold">Location:</strong> finds hazards ahead in Ride
                  Mode and pins your stopped reports.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Camera className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rs-orange)]" />
                <span>
                  <strong className="font-semibold">Camera:</strong> attaches a hazard photo (EXIF
                  metadata is stripped before upload).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rs-orange)]" />
                <span>
                  <strong className="font-semibold">Motion sensors:</strong> optional bump
                  detection reviewed strictly after your ride ends.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rs-orange)]" />
                <span>
                  <strong className="font-semibold">Notifications:</strong> lets you know when a
                  report you filed is marked fixed.
                </span>
              </li>
            </ul>

            <div className="flex items-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3 py-2 text-xs text-[var(--rs-text-muted)]">
              <Shield className="h-4 w-4 shrink-0 text-[var(--rs-orange)]" />
              <span>Never type or tap while riding. Report only when stopped.</span>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => completeOnboarding(false)}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
            >
              {saving ? 'Opening map…' : 'Open RoadSense map'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
