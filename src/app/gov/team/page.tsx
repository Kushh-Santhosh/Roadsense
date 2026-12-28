'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function GovTeamPage() {
  const { data: rows = [] } = useQuery({
    queryKey: ['gov-team-officers'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('officers')
        .select('id, designation, office_address, public_contact, is_demo');
      return (data as Array<{
        id: string;
        designation: string;
        office_address: string | null;
        public_contact: string | null;
        is_demo: boolean;
      }>) ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Officers &amp; Field Teams
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--rs-text-muted)]">
          All seeded officer records are fictional demo accounts. Invites are issued via Platform
          Admin with mandatory authenticator app (TOTP) setup.
        </p>
      </div>

      <div className="divide-y divide-[var(--rs-border)] rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] overflow-hidden">
        {rows.map((o) => (
          <div
            key={o.id}
            className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-[var(--rs-surface-muted)]/45 transition-colors"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 shrink-0 text-[var(--rs-orange-ink)]" />
                <p className="text-sm font-semibold text-[var(--rs-text)]">{o.designation}</p>
              </div>
              <p className="text-xs text-[var(--rs-text-muted)]">{o.office_address ?? 'Bengaluru'}</p>
            </div>
            <div className="flex items-center gap-2.5">
              {o.public_contact && (
                <span className="font-mono text-xs text-[var(--rs-text-muted)]">{o.public_contact}</span>
              )}
              {o.is_demo && (
                <span className="rounded-full bg-[var(--rs-surface-muted)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--rs-text-muted)]">
                  Demo
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
