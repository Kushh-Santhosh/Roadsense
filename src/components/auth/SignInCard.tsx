'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Mail, RotateCcw, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import { OtpInput } from '@/components/auth/OtpInput';

export function SignInCard() {
  const tAuth = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const reason = searchParams.get('reason');

  const demoEnabled = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === 'true';

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [message, setMessage] = useState<{ kind: 'info' | 'error'; text: string } | null>(
    reason === 'session_expired'
      ? { kind: 'info', text: 'Your officer session expired after 12 hours of inactivity. Please sign in again.' }
      : null,
  );

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const sendOtp = async (targetEmail: string) => {
    setLoading(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: targetEmail.trim().toLowerCase(),
        options: { shouldCreateUser: true },
      });
      if (error) {
        setMessage({ kind: 'error', text: error.message });
      } else {
        setStep('otp');
        setCode('');
        setResendCooldown(30);
        setMessage({
          kind: 'info',
          text: `We sent a 6-digit code to ${targetEmail.trim()}. On local dev, check Mailpit at http://127.0.0.1:54324.`,
        });
      }
    } catch (err) {
      setMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to send code right now.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await sendOtp(email);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) return;
    setLoading(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code,
        type: 'email',
      });
      if (error) {
        setMessage({
          kind: 'error',
          text: error.message.toLowerCase().includes('expired')
            ? 'That code expired. Tap resend to get a new one.'
            : 'That code did not match. Check the 6 digits and try again.',
        });
        return;
      }

      if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')) {
        router.push(nextPath);
        router.refresh();
        return;
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('platform_role, onboarding_completed')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile?.platform_role === 'platform_admin') {
          router.push('/admin');
        } else {
          const { data: jurisdictions } = await supabase
            .from('officer_jurisdictions')
            .select('role')
            .eq('officer_id', data.user.id)
            .eq('active', true);

          if (jurisdictions && jurisdictions.length > 0) {
            router.push('/gov');
          } else if (!profile?.onboarding_completed) {
            router.push('/app/onboarding');
          } else {
            router.push('/app');
          }
        }
        router.refresh();
      }
    } catch (err) {
      setMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Verification failed.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setMessage(null);
    if (!googleEnabled) {
      setMessage({
        kind: 'info',
        text: 'Google sign-in is ready to enable once OAuth credentials are added (see docs/OWNER-SETUP.md). Use Email code or Try the demo meanwhile.',
      });
      return;
    }

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ''}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      setMessage({ kind: 'error', text: error.message });
    }
  };

  return (
    <section
      aria-label="Sign in"
      className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 shadow-[var(--rs-shadow-float)] sm:p-7"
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
          onClick={handleGoogleSignIn}
          className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-4 text-sm font-semibold text-[var(--rs-text)] transition-colors duration-150 hover:bg-[var(--rs-surface-muted)]"
        >
          <span>{tAuth('continueGoogle')}</span>
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-[var(--rs-border)]" />
          <span className="px-3 text-xs font-medium text-[var(--rs-text-muted)]">or</span>
          <div className="flex-1 border-t border-[var(--rs-border)]" />
        </div>

        {step === 'email' ? (
          <form onSubmit={handleEmailSubmit} className="space-y-3">
            <label htmlFor="welcome-email" className="block text-sm font-medium text-[var(--rs-text)]">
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
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] transition-colors duration-150 hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
            >
              <span>{loading ? 'Sending…' : tAuth('sendCode')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--rs-text)]">
                {tAuth('enterCode')}
              </p>
              <p className="text-xs font-mono text-[var(--rs-text-muted)]">{email}</p>
            </div>

            <OtpInput value={code} onChange={setCode} disabled={loading} />

            <button
              type="submit"
              disabled={loading || code.length < 6}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-semibold text-[#142536] transition-colors duration-150 hover:bg-[var(--rs-orange-hover)] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Verifying…' : tAuth('verifyCode')}</span>
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setCode('');
                  setMessage(null);
                }}
                className="font-medium text-[var(--rs-text-muted)] hover:text-[var(--rs-text)] underline-offset-4 hover:underline"
              >
                Use different email
              </button>
              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={() => sendOtp(email)}
                className="inline-flex items-center gap-1 font-medium text-[var(--rs-text-muted)] hover:text-[var(--rs-text)] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {resendCooldown > 0
                  ? tAuth('resendIn', { seconds: resendCooldown })
                  : tAuth('resendNow')}
              </button>
            </div>
          </form>
        )}

        {message && (
          <p
            role="status"
            className={
              message.kind === 'error'
                ? 'rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200'
                : 'rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--rs-text-muted)]'
            }
          >
            {message.text}
          </p>
        )}

        {demoEnabled && (
          <Link
            href="/demo"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60 px-4 text-xs font-semibold text-[var(--rs-text)] transition-colors duration-150 hover:bg-[var(--rs-surface-muted)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--rs-orange)]" aria-hidden="true" />
            <span>{tAuth('tryDemo')} (judges &amp; testing)</span>
          </Link>
        )}

        <p className="text-xs leading-relaxed text-[var(--rs-text-muted)]">
          City engineers and field contractors sign in using an invite link and an authenticator
          app.
        </p>
      </div>
    </section>
  );
}
