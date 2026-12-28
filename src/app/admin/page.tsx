'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('ward_engineer');
  const [designation, setDesignation] = useState('Assistant Engineer, Demo Ward');

  const { data: corps = [] } = useQuery({
    queryKey: ['admin-corps'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase.from('corporations').select('id, name, short_code, is_demo');
      return (data as Array<{ id: string; name: string; short_code: string; is_demo: boolean }>) ?? [];
    },
  });

  const { data: events = [] } = useQuery({
    queryKey: ['admin-audit-events'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('hazard_events')
        .select('id, event, actor_role, to_status, created_at')
        .order('created_at', { ascending: false })
        .limit(12);
      return (data as Array<{
        id: string;
        event: string;
        actor_role: string;
        to_status: string | null;
        created_at: string;
      }>) ?? [];
    },
  });

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from('officer_invites').insert({
      email: inviteEmail.trim().toLowerCase(),
      role: inviteRole,
      designation,
    });
    if (error) toast.error(error.message);
    else {
      toast.success(`Officer invite created for ${inviteEmail.trim()}.`);
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['admin-audit-events'] });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Platform Administration
        </h1>
        <p className="mt-1 text-sm text-[var(--rs-text-muted)]">
          Manage Greater Bengaluru Authority corporations (demo workspace), invite officers, and
          inspect the insert-only audit log.
        </p>
      </div>

      <section className="divide-y divide-[var(--rs-border)] rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:divide-y-0 sm:gap-px sm:bg-[var(--rs-border)] overflow-hidden">
        {corps.map((c) => (
          <div
            key={c.id}
            className="bg-[var(--rs-surface)] p-4 flex items-center gap-3"
          >
            <Building2 className="h-4 w-4 shrink-0 text-[var(--rs-orange-ink)]" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{c.name}</p>
              <p className="font-mono text-[11px] text-[var(--rs-text-muted)]">
                {c.short_code} {c.is_demo ? '· Demo' : ''}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--rs-orange-ink)]" />
          <h2 className="text-sm font-semibold">Invite city officer (authenticator MFA required)</h2>
        </div>
        <form onSubmit={createInvite} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="officer@example.gov.in"
            className="min-h-11 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-bg)] px-3 text-base md:text-sm"
          />
          <input
            type="text"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Designation"
            className="min-h-11 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-bg)] px-3 text-base md:text-sm"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            className="min-h-11 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-bg)] px-3 text-base md:text-sm"
          >
            <option value="ward_engineer">Ward Engineer</option>
            <option value="division_head">Division Head</option>
            <option value="corporation_admin">Corporation Admin</option>
            <option value="field_engineer">Field Engineer</option>
          </select>
          <button
            type="submit"
            className="rs-pressable inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--rs-orange)] text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
          >
            <Plus className="h-4 w-4" /> Create invite
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] overflow-hidden">
        <div className="border-b border-[var(--rs-border)] px-5 py-3">
          <h2 className="text-sm font-semibold">Recent audit trail (hazard_events)</h2>
        </div>
        <ul className="divide-y divide-[var(--rs-border)] text-xs">
          {events.map((ev) => (
            <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-[var(--rs-surface-muted)]/45 transition-colors">
              <span className="font-semibold capitalize">{ev.event.replaceAll('_', ' ')}</span>
              <span className="font-mono text-[var(--rs-text-muted)]">
                {ev.actor_role} · {ev.to_status ?? '—'}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
