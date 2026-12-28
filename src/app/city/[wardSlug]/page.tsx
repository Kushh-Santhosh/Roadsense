'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from '@/components/brand/Logo';

export default function WardProfilePage() {
  const { wardSlug } = useParams<{ wardSlug: string }>();

  const { data: ward } = useQuery({
    queryKey: ['ward-profile', wardSlug],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('ward_scorecards')
        .select('*')
        .eq('ward_slug', wardSlug)
        .maybeSingle();
      return data as {
        ward_name: string;
        ward_number: number;
        corporation_name: string;
        open_hazards: number;
        critical_open: number;
        resolved_hazards: number;
        overdue_work_orders: number;
      } | null;
    },
  });

  return (
    <div className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)]">
      <header className="border-b border-[var(--rs-border)] bg-[var(--rs-surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/city">
            <Logo variant="compact" size="md" />
          </Link>
          <span className="text-xs text-[var(--rs-text-muted)]">Demo ward profile</span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-5">
        <Link href="/city" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--rs-text-muted)]">
          <ArrowLeft className="h-3.5 w-3.5" /> All demo wards
        </Link>

        {ward ? (
          <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[var(--rs-orange)]">
                Ward {ward.ward_number} · {ward.corporation_name} (Demo)
              </p>
              <h1 className="text-2xl font-bold tracking-tight">{ward.ward_name}</h1>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
              <div className="rounded-xl bg-[var(--rs-surface-muted)] p-3">
                <p className="text-xs text-[var(--rs-text-muted)]">Open</p>
                <p className="font-mono text-2xl font-bold tabular-nums">{ward.open_hazards}</p>
              </div>
              <div className="rounded-xl bg-[var(--rs-surface-muted)] p-3">
                <p className="text-xs text-[var(--rs-text-muted)]">Critical</p>
                <p className="font-mono text-2xl font-bold tabular-nums text-red-600">{ward.critical_open}</p>
              </div>
              <div className="rounded-xl bg-[var(--rs-surface-muted)] p-3">
                <p className="text-xs text-[var(--rs-text-muted)]">Fixed</p>
                <p className="font-mono text-2xl font-bold tabular-nums text-emerald-700">{ward.resolved_hazards}</p>
              </div>
              <div className="rounded-xl bg-[var(--rs-surface-muted)] p-3">
                <p className="text-xs text-[var(--rs-text-muted)]">Overdue</p>
                <p className="font-mono text-2xl font-bold tabular-nums">{ward.overdue_work_orders}</p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--rs-text-muted)]">Loading ward profile…</p>
        )}
      </main>
    </div>
  );
}
