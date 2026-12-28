'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Building2, ChevronRight, LogOut, Settings, Shield, Smartphone } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import type { UserProfile } from '@/types/roadsense';

export default function MePage() {
  const router = useRouter();

  const { data } = useQuery({
    queryKey: ['my-profile-summary'],
    queryFn: async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      const { data: jurisdictions } = await supabase
        .from('officer_jurisdictions')
        .select('role')
        .eq('officer_id', user.id)
        .eq('active', true);
      return {
        email: user.email,
        profile: profile as UserProfile | null,
        hasOfficerRole: Boolean(jurisdictions && jurisdictions.length > 0),
      };
    },
  });

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut({ scope: 'global' });
    router.push('/');
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-6 space-y-5">
      <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            {data?.profile?.display_name ?? 'RoadSense Rider'}
          </h1>
          <p className="font-mono text-xs text-[var(--rs-text-muted)]">{data?.email ?? '—'}</p>
          {data?.profile?.home_area && (
            <p className="mt-1 text-xs text-[var(--rs-text-muted)]">
              Home area: {data.profile.home_area}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--rs-surface-muted)] p-3 text-center">
          <div>
            <p className="text-[11px] text-[var(--rs-text-muted)]">Trust level</p>
            <p className="font-mono text-lg font-bold tabular-nums">
              L{data?.profile?.trust_level ?? 1}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--rs-text-muted)]">Reports</p>
            <p className="font-mono text-lg font-bold tabular-nums">
              {data?.profile?.reports_count ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--rs-text-muted)]">Confirmed</p>
            <p className="font-mono text-lg font-bold tabular-nums">
              {data?.profile?.confirmations_count ?? 0}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <LocaleToggle />
          <ThemeToggle />
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] divide-y divide-[var(--rs-border)] overflow-hidden">
        <Link href="/app/devices" className="flex min-h-13 items-center justify-between px-4 text-sm font-medium hover:bg-[var(--rs-surface-muted)]/50">
          <span className="inline-flex items-center gap-2.5"><Smartphone className="h-4 w-4 text-[var(--rs-orange)]" /> Helmet &amp; car speakers</span>
          <ChevronRight className="h-4 w-4 text-[var(--rs-text-muted)]" />
        </Link>
        <Link href="/app/settings" className="flex min-h-13 items-center justify-between px-4 text-sm font-medium hover:bg-[var(--rs-surface-muted)]/50">
          <span className="inline-flex items-center gap-2.5"><Settings className="h-4 w-4 text-[var(--rs-orange)]" /> Alerts, privacy &amp; data</span>
          <ChevronRight className="h-4 w-4 text-[var(--rs-text-muted)]" />
        </Link>
        <Link href="/city" className="flex min-h-13 items-center justify-between px-4 text-sm font-medium hover:bg-[var(--rs-surface-muted)]/50">
          <span className="inline-flex items-center gap-2.5"><Building2 className="h-4 w-4 text-[var(--rs-orange)]" /> Bengaluru demo city scorecard</span>
          <ChevronRight className="h-4 w-4 text-[var(--rs-text-muted)]" />
        </Link>
        <Link href="/helmet" className="flex min-h-13 items-center justify-between px-4 text-sm font-medium hover:bg-[var(--rs-surface-muted)]/50">
          <span className="inline-flex items-center gap-2.5"><Shield className="h-4 w-4 text-[var(--rs-orange)]" /> Helmet module overview</span>
          <ChevronRight className="h-4 w-4 text-[var(--rs-text-muted)]" />
        </Link>
        {data?.hasOfficerRole && (
          <Link href="/gov" className="flex min-h-13 items-center justify-between px-4 text-sm font-semibold text-[var(--rs-orange)] hover:bg-[var(--rs-surface-muted)]/50">
            <span>Switch to City Officer Portal</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <button
        type="button"
        onClick={signOut}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] text-sm font-semibold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
      >
        <LogOut className="h-4 w-4" /> Sign out everywhere
      </button>
    </div>
  );
}
