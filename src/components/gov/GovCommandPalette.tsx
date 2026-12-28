'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import {
  BarChart3,
  ClipboardList,
  HardHat,
  Kanban,
  LayoutDashboard,
  Map,
  Search,
  Settings,
  UserCheck,
  Users,
} from 'lucide-react';

export function GovCommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-[14vh] px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Jump to ward, hazard or portal screen">
          <div className="flex items-center gap-2 border-b border-[var(--rs-border)] px-4">
            <Search className="h-4 w-4 text-[var(--rs-text-muted)]" />
            <Command.Input
              autoFocus
              placeholder="Jump to screen or action…"
              className="min-h-12 w-full bg-transparent text-sm text-[var(--rs-text)] placeholder:text-[var(--rs-text-muted)] focus:outline-none"
            />
          </div>
          <Command.List className="max-h-72 overflow-y-auto p-2 text-sm">
            <Command.Empty className="px-3 py-6 text-center text-xs text-[var(--rs-text-muted)]">
              No matching view.
            </Command.Empty>
            <Command.Group heading="Operations" className="text-xs font-semibold text-[var(--rs-text-muted)] px-2 py-1">
              {[
                { label: 'Overview', href: '/gov', Icon: LayoutDashboard },
                { label: 'Report queue', href: '/gov/queue', Icon: ClipboardList },
                { label: 'Jurisdiction map', href: '/gov/map', Icon: Map },
                { label: 'Work orders board', href: '/gov/work-orders', Icon: Kanban },
                { label: 'Field jobs', href: '/gov/field', Icon: HardHat },
                { label: 'Analytics & exports', href: '/gov/analytics', Icon: BarChart3 },
                { label: 'Team & invites', href: '/gov/team', Icon: Users },
                { label: 'Officer profile', href: '/gov/profile', Icon: UserCheck },
                { label: 'SLA settings', href: '/gov/settings', Icon: Settings },
              ].map(({ label, href, Icon }) => (
                <Command.Item
                  key={href}
                  onSelect={() => go(href)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[var(--rs-text)] data-[selected=true]:bg-[var(--rs-surface-muted)]"
                >
                  <Icon className="h-4 w-4 text-[var(--rs-orange)]" />
                  <span>{label}</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
