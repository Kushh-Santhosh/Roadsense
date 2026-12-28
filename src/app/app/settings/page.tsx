'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { useAppLocale } from '@/components/providers/AppProviders';

export default function SettingsPage() {
  const router = useRouter();
  const { locale, setLocale } = useAppLocale();
  const [alertDistance, setAlertDistance] = useState(300);
  const [voiceOn, setVoiceOn] = useState(true);
  const [vibrationOn, setVibrationOn] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const savePrefs = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from('profiles')
      .update({
        alert_distance_m: alertDistance,
        voice_enabled: voiceOn,
        vibration_enabled: vibrationOn,
        language: locale,
      })
      .eq('id', user.id);
    if (error) toast.error(error.message);
    else toast.success('Preferences saved.');
  };

  const downloadData = async () => {
    try {
      const res = await fetch('/api/account/export');
      if (!res.ok) throw new Error('Could not export your data.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'roadsense-my-data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Downloaded your RoadSense data.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm('Delete your account? Past hazard reports stay anonymous as "A rider".')) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch('/api/account/delete', { method: 'POST' });
      if (!res.ok) throw new Error('Could not delete account.');
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Account deletion failed.');
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-6 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Settings &amp; privacy</h1>
        <p className="text-sm text-[var(--rs-text-muted)]">
          Control Ride Mode warnings, language, and your data.
        </p>
      </div>

      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm font-semibold">
            <label htmlFor="alert-dist">Warning lead distance</label>
            <span className="font-mono tabular-nums text-[#B45309] dark:text-[#F59B42]">
              {alertDistance} m
            </span>
          </div>
          <input
            id="alert-dist"
            type="range"
            min={100}
            max={500}
            step={25}
            value={alertDistance}
            onChange={(e) => setAlertDistance(Number(e.target.value))}
            className="w-full accent-[var(--rs-orange)]"
          />
          <p className="text-xs text-[var(--rs-text-muted)]">
            Warnings fire at max(120 m, 10 s of travel), capped by this setting.
          </p>
        </div>

        <label className="flex items-center justify-between text-sm">
          <span>Spoken voice warnings</span>
          <input
            type="checkbox"
            checked={voiceOn}
            onChange={(e) => setVoiceOn(e.target.checked)}
            className="h-5 w-5 accent-[var(--rs-orange)]"
          />
        </label>

        <label className="flex items-center justify-between text-sm">
          <span>Phone vibration alerts</span>
          <input
            type="checkbox"
            checked={vibrationOn}
            onChange={(e) => setVibrationOn(e.target.checked)}
            className="h-5 w-5 accent-[var(--rs-orange)]"
          />
        </label>

        <div className="flex items-center justify-between text-sm">
          <label htmlFor="settings-lang">Voice &amp; UI language</label>
          <select
            id="settings-lang"
            value={locale}
            onChange={(e) => setLocale(e.target.value === 'kn' ? 'kn' : 'en')}
            className="min-h-10 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3 text-sm"
          >
            <option value="en">English</option>
            <option value="kn">ಕನ್ನಡ (Kannada)</option>
          </select>
        </div>

        <p className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-3 text-xs text-[var(--rs-text-muted)]">
          Honest limitation: as a web app, Ride Mode requires your screen to stay on for warnings.
          Background alerts arrive with our future native mobile wrapper.
        </p>

        <button
          type="button"
          onClick={savePrefs}
          className="min-h-12 w-full rounded-xl bg-[var(--rs-orange)] text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
        >
          Save preferences
        </button>
      </section>

      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-3">
        <h2 className="text-sm font-bold">Your data &amp; account</h2>
        <button
          type="button"
          onClick={downloadData}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--rs-border)] text-sm font-semibold hover:bg-[var(--rs-surface-muted)]"
        >
          <Download className="h-4 w-4" /> Download my data (JSON)
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={deleteAccount}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-300 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300"
        >
          <Trash2 className="h-4 w-4" /> {deleting ? 'Deleting…' : 'Delete my account'}
        </button>
      </section>
    </div>
  );
}
