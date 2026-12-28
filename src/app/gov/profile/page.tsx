'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';

export default function GovProfilePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ['gov-my-profile'],
    queryFn: async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data: officer } = await supabase
        .from('officers')
        .select('designation, office_address, public_contact, show_contact_publicly')
        .eq('id', user.id)
        .maybeSingle();
      return { email: user.email, userId: user.id, officer };
    },
  });

  const togglePublicContact = async () => {
    if (!profile?.officer) return;
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from('officers')
        .update({ show_contact_publicly: !profile.officer.show_contact_publicly })
        .eq('id', profile.userId);
      toast.success('Updated public contact visibility.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Officer Profile</h1>
      <div className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-6 space-y-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold">{profile?.officer?.designation ?? 'City Officer'}</p>
          <p className="font-mono text-xs text-[var(--rs-text-muted)]">{profile?.email}</p>
          <p className="text-xs text-[var(--rs-text-muted)]">
            {profile?.officer?.office_address ?? 'Bengaluru Demo Municipal Office'}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={togglePublicContact}
          className="rs-pressable min-h-11 rounded-full border border-[var(--rs-border)] px-4 text-xs font-semibold hover:bg-[var(--rs-surface-muted)]"
        >
          Public contact visible: {profile?.officer?.show_contact_publicly ? 'Yes' : 'No'}
        </button>

        <div className="border-t border-[var(--rs-border)] pt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const supabase = createClient();
              await supabase.auth.signOut({ scope: 'global' });
              router.push('/');
            }}
            className="rs-pressable inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--rs-border)] px-4 text-xs font-semibold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-4 w-4" /> Sign out everywhere
          </button>
        </div>
      </div>
    </div>
  );
}
