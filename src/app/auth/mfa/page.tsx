'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { OtpInput } from '@/components/auth/OtpInput';
import { createClient } from '@/lib/supabase/client';

function MfaPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/gov';

  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'loading' | 'enroll' | 'verify'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      const supabase = createClient();
      const { data: factorsData, error: listErr } = await supabase.auth.mfa.listFactors();
      if (!active) return;

      if (listErr) {
        setError(listErr.message);
        return;
      }

      const verifiedTotp = factorsData?.totp?.find((f) => f.status === 'verified');
      if (verifiedTotp) {
        setFactorId(verifiedTotp.id);
        setMode('verify');
        return;
      }

      const { data: enrolled, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'RoadSense Officer Authenticator',
      });
      if (!active) return;

      if (enrollErr || !enrolled) {
        setError(enrollErr?.message || 'Could not start authenticator setup.');
        return;
      }

      setFactorId(enrolled.id);
      setQrCode(enrolled.totp.qr_code);
      setSecret(enrolled.totp.secret);
      setMode('enroll');
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId || code.length < 6) return;
    setSubmitting(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
      if (chErr || !challenge) {
        setError(chErr?.message || 'Could not create verification challenge.');
        return;
      }
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code,
      });
      if (verErr) {
        setError('Invalid authenticator code. Try the current 6-digit code in your app.');
        return;
      }
      router.push(nextPath.startsWith('/') ? nextPath : '/gov');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)] flex flex-col">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="RoadSense">
            <Logo variant="compact" size="md" />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
        <div className="w-full space-y-5 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 shadow-[var(--rs-shadow-float)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--rs-surface-muted)] text-[var(--rs-orange)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                {mode === 'enroll' ? 'Set up authenticator app' : 'Verify authenticator code'}
              </h1>
              <p className="text-xs text-[var(--rs-text-muted)]">
                Required for city engineers and platform admins.
              </p>
            </div>
          </div>

          {mode === 'loading' && (
            <p className="text-sm text-[var(--rs-text-muted)]">Checking authenticator status…</p>
          )}

          {mode === 'enroll' && qrCode && (
            <div className="space-y-3">
              <p className="text-sm text-[var(--rs-text-muted)]">
                Scan this QR code with Google Authenticator, 1Password, or Authy, then enter the
                6-digit code below.
              </p>
              <div className="flex justify-center rounded-xl border border-[var(--rs-border)] bg-white p-4">
                <img src={qrCode} alt="Authenticator TOTP QR code" className="h-44 w-44" />
              </div>
              {secret && (
                <p className="text-center font-mono text-xs text-[var(--rs-text-muted)] break-all">
                  Manual key: {secret}
                </p>
              )}
            </div>
          )}

          {(mode === 'enroll' || mode === 'verify') && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <OtpInput value={code} onChange={setCode} disabled={submitting} />
              <button
                type="submit"
                disabled={submitting || code.length < 6}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
              >
                {submitting ? 'Verifying…' : 'Verify and enter portal'}
              </button>
            </form>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
            >
              {error}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default function MfaPage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh bg-[var(--rs-bg)]" />}>
      <MfaPageInner />
    </React.Suspense>
  );
}
