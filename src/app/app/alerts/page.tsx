'use client';

import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatRelativeTime } from '@/types/roadsense';

export default function AlertsPage() {
  const queryClient = useQueryClient();

  const { data: notices = [] } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('notifications')
        .select('id, title, body, kind, read_at, created_at')
        .order('created_at', { ascending: false })
        .limit(40);
      return (data as Array<{
        id: string;
        title: string;
        body: string;
        kind: string;
        read_at: string | null;
        created_at: string;
      }>) ?? [];
    },
  });

  const markAllRead = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('read_at', null);
    queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Alerts &amp; notices</h1>
          <p className="text-sm text-[var(--rs-text-muted)]">
            Saved-route warnings and &ldquo;your report was fixed&rdquo; updates.
          </p>
        </div>
        {notices.length > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--rs-border)] px-3 text-xs font-semibold"
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {notices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--rs-border)] bg-[var(--rs-surface)] p-8 text-center space-y-2">
          <Bell className="mx-auto h-7 w-7 text-[var(--rs-text-muted)]" />
          <p className="text-sm font-semibold">All caught up</p>
          <p className="text-xs text-[var(--rs-text-muted)]">
            Updates appear here when a hazard you reported is verified, repaired, or needs
            reconfirmation.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {notices.map((n) => (
            <li
              key={n.id}
              className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">{n.title}</p>
                <span className="font-mono text-[11px] text-[var(--rs-text-muted)]">
                  {formatRelativeTime(n.created_at)}
                </span>
              </div>
              <p className="text-xs text-[var(--rs-text-muted)]">{n.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
