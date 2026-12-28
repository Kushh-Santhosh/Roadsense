'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, HardHat, ShieldCheck, User, ArrowRight } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

const DEMO_ROLES = [
  {
    key: 'rider',
    title: 'Demo Rider',
    name: 'Ananya Rao',
    scope: 'Koramangala commuter · full rider app, report, route, Ride Mode & helmet simulator',
    Icon: User,
  },
  {
    key: 'ward_engineer',
    title: 'Assistant Engineer (Ward)',
    name: 'Suresh Hegde',
    scope: 'Koramangala Ward only · cannot access Whitefield hazards or work orders',
    Icon: Building2,
  },
  {
    key: 'division_head',
    title: 'Executive Engineer (Division)',
    name: 'Kavitha Murthy',
    scope: 'South Division · sees overdue SLA escalations across Koramangala & HSR Layout',
    Icon: Building2,
  },
  {
    key: 'corporation_admin',
    title: 'Chief Engineer (Corporation)',
    name: 'Rajeshwari Kulkarni',
    scope: 'Bengaluru South City Corp · read-only analytics & oversight',
    Icon: Building2,
  },
  {
    key: 'field_engineer',
    title: 'Field Team / Contractor',
    name: 'Manjunath K',
    scope: 'Assigned repair jobs · mobile upload with 50 m GPS check',
    Icon: HardHat,
  },
  {
    key: 'platform_admin',
    title: 'RoadSense Platform Admin',
    name: 'Local Dev Admin',
    scope: 'Corporations, divisions, wards GeoJSON, officer invites & demo reset',
    Icon: ShieldCheck,
  },
] as const;

export default function DemoPage() {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signInAs = async (role: string) => {
    setLoadingRole(role);
    setError(null);
    try {
      const res = await fetch('/api/demo/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const json = (await res.json()) as { redirect?: string; error?: string };
      if (!res.ok) throw new Error(json.error || 'Demo sign-in failed.');
      router.push(json.redirect || '/app');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
      setLoadingRole(null);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)] flex flex-col">
      <div className="bg-[var(--rs-navy)] px-4 py-2 text-center text-xs font-medium text-white">
        Demo mode · Fictional accounts &amp; seeded Bengaluru demo data only · MFA skipped for demo
        accounts
      </div>

      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Back to welcome screen">
            <Logo variant="compact" size="md" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <div className="space-y-2 mb-6">
          <h1 className="font-display text-3xl font-bold tracking-tight">Try the RoadSense demo</h1>
          <p className="text-sm text-[var(--rs-text-muted)]">
            Choose a fictional demo account to inspect the rider experience or the ward-scoped city
            operations workspace. Disabled automatically in production.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DEMO_ROLES.map(({ key, title, name, scope, Icon }) => {
            const busy = loadingRole === key;
            return (
              <button
                key={key}
                type="button"
                disabled={loadingRole !== null}
                onClick={() => signInAs(key)}
                className="flex min-h-[116px] flex-col justify-start rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 text-left transition-colors duration-150 hover:border-[var(--rs-orange)] hover:bg-[var(--rs-surface-muted)]/40 disabled:opacity-60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--rs-surface-muted)] text-[var(--rs-orange)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[var(--rs-text)]">{title}</p>
                      <p className="text-xs text-[var(--rs-text-muted)]">{name}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--rs-text-muted)]" />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[var(--rs-text-muted)]">
                  {busy ? 'Signing in…' : scope}
                </p>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
