import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Back to RoadSense">
            <Logo variant="compact" size="sm" />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
          RoadSense collects only the information needed to warn riders about road hazards and route
          repairs to the right ward. Photos uploaded with hazard reports are resized on your device
          and stripped of EXIF metadata (including device details and embedded GPS tags) before
          upload.
        </p>
        <p className="text-sm leading-relaxed text-[var(--rs-text-muted)]">
          Other riders never see your email address or identity on the map. You can download your
          account data or delete your account at any time from Settings; deleting your account
          anonymizes your past hazard reports so road warnings remain useful for everyone.
        </p>
      </main>
    </div>
  );
}
