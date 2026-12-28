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
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Officers &amp; Field Teams</h1>
        <p className="text-xs text-[var(--rs-text-muted)]">
          All seeded officer records are fictional demo accounts. Invites are issued via Platform
          Admin with mandatory authenticator app (TOTP) setup.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {rows.map((o) => (
          <div
            key={o.id}
            className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[var(--rs-orange)]" />
                <p className="text-sm font-bold">{o.designation}</p>
              </div>
              {o.is_demo && (
                <span className="rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--rs-text-muted)]">
                  Demo
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--rs-text-muted)]">{o.office_address ?? 'Bengaluru'}</p>
            {o.public_contact && (
              <p className="font-mono text-xs text-[var(--rs-text-muted)]">{o.public_contact}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
