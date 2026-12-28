'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';

interface InviteSummary {
  email: string;
  designation: string;
  role: string;
  ward_name: string | null;
}

function InviteInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');

  const [invite, setInvite] = useState<InviteSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/auth/invite?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = (await res.json()) as { invite?: InviteSummary; error?: string };
        if (!res.ok) throw new Error(json.error || 'Invite lookup failed.');
        setInvite(json.invite ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Invalid invite.'));
  }, [token]);

  const handleAccept = async () => {
    if (!token) return;
    setAccepting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const json = (await res.json()) as { redirect?: string; error?: string };
      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/?next=${encodeURIComponent(`/auth/invite?token=${token}`)}`);
          return;
        }
        throw new Error(json.error || 'Could not accept invite.');
      }
      router.push(json.redirect || '/auth/mfa?next=/gov');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept invite.');
    } finally {
      setAccepting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)] flex flex-col">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center px-4 sm:px-6">
          <Link href="/">
            <Logo variant="compact" size="md" />
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
        <div className="w-full space-y-5 rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 shadow-[var(--rs-shadow-float)]">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-6 w-6 text-[var(--rs-orange)]" aria-hidden="true" />
            <h1 className="text-lg font-bold tracking-tight">Officer Invitation</h1>
          </div>

          {!token && (
            <p className="text-sm text-[var(--rs-text-muted)]">
              Missing invite token. Ask your division head or platform admin to send a fresh invite
              link.
            </p>
          )}

          {invite && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-4 space-y-1.5 text-sm">
                <p className="font-semibold text-[var(--rs-text)]">{invite.designation}</p>
                <p className="text-xs text-[var(--rs-text-muted)]">
                  Role: {invite.role.replaceAll('_', ' ')}
                </p>
                {invite.ward_name && (
                  <p className="text-xs text-[var(--rs-text-muted)]">Ward: {invite.ward_name}</p>
                )}
                <p className="font-mono text-xs text-[var(--rs-text-muted)]">{invite.email}</p>
              </div>
              <p className="text-xs text-[var(--rs-text-muted)]">
                Accepting links this officer role to your account and prompts authenticator app
                (TOTP) setup before the city portal opens.
              </p>
              <button
                type="button"
                disabled={accepting}
                onClick={handleAccept}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
              >
                {accepting ? 'Accepting…' : 'Accept invite & set up MFA'}
              </button>
            </div>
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

export default function InvitePage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh bg-[var(--rs-bg)]" />}>
      <InviteInner />
    </React.Suspense>
  );
}
