'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  ClipboardList,
  HardHat,
  Kanban,
  LayoutDashboard,
  Map,
  Menu,
  Search,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { GovCommandPalette } from '@/components/gov/GovCommandPalette';
import { cn } from '@/lib/utils';

export function GovShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations('gov');
  const tBrand = useTranslations('brand');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const opsLinks = [
    { href: '/gov', label: t('overview'), Icon: LayoutDashboard, exact: true },
    { href: '/gov/queue', label: t('queue'), Icon: ClipboardList, exact: false },
    { href: '/gov/map', label: t('map'), Icon: Map, exact: false },
    { href: '/gov/work-orders', label: t('workOrders'), Icon: Kanban, exact: false },
    { href: '/gov/field', label: t('field'), Icon: HardHat, exact: false },
  ];

  const oversightLinks = [
    { href: '/gov/analytics', label: t('analytics'), Icon: BarChart3, exact: false },
    { href: '/gov/team', label: t('team'), Icon: Users, exact: false },
    { href: '/gov/profile', label: t('profile'), Icon: UserCheck, exact: false },
    { href: '/gov/settings', label: t('settings'), Icon: Settings, exact: false },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const renderNavGroup = (label: string, items: typeof opsLinks, closeOnClick = false) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[11px] font-medium text-[var(--rs-text-muted)]">{label}</p>
      {items.map(({ href, label: itemLabel, Icon, exact }) => {
        const active = isActive(href, exact);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            onClick={closeOnClick ? () => setMobileMenuOpen(false) : undefined}
            className={cn(
              'rs-pressable flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium transition-colors',
              active
                ? 'bg-[var(--rs-surface-muted)] text-[var(--rs-text)] font-semibold'
                : 'text-[var(--rs-text-muted)] hover:bg-[var(--rs-surface-muted)]/60 hover:text-[var(--rs-text)]',
            )}
          >
            <Icon className={cn('h-4 w-4 shrink-0', active && 'text-[var(--rs-orange-ink)]')} strokeWidth={1.75} />
            <span className="truncate">{itemLabel}</span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full bg-[var(--rs-bg)] text-[var(--rs-text)]">
      {/* Linear-style 232px dense desktop sidebar */}
      <aside
        aria-label="Government portal navigation"
        className="hidden lg:flex lg:w-[232px] shrink-0 flex-col border-r border-[var(--rs-border)] bg-[var(--rs-surface)]"
      >
        <div className="flex h-14 items-center px-4 border-b border-[var(--rs-border)]">
          <Link href="/gov" aria-label="RoadSense City Portal" className="rs-pressable">
            <Logo variant="compact" size="sm" />
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
          {renderNavGroup('Operations', opsLinks)}
          {renderNavGroup('Oversight', oversightLinks)}
        </nav>
        <div className="border-t border-[var(--rs-border)] p-3 flex items-center justify-between gap-2">
          <LocaleToggle />
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--rs-surface)] border-r border-[var(--rs-border)] pt-safe">
            <div className="flex h-14 items-center justify-between px-4 border-b border-[var(--rs-border)]">
              <Logo variant="compact" size="sm" />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rs-pressable inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--rs-text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
              {renderNavGroup('Operations', opsLinks, true)}
              {renderNavGroup('Oversight', oversightLinks, true)}
            </nav>
            <div className="border-t border-[var(--rs-border)] p-3 pb-safe flex items-center justify-between gap-2">
              <LocaleToggle />
              <ThemeToggle />
            </div>
          </aside>
        </div>
      )}

      {/* Main console column */}
      <div className="flex flex-1 min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--rs-border)] bg-[var(--rs-surface)]/92 backdrop-blur-xl px-4 lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="rs-pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--rs-border)] text-[var(--rs-text)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex items-center gap-2.5">
              <p className="truncate text-sm font-semibold text-[var(--rs-text)]">
                Bengaluru Operations
              </p>
              <span className="hidden sm:inline-flex truncate items-center rounded-full bg-[var(--rs-surface-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--rs-text-muted)]">
                {tBrand('demoWorkspace')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Quick jump command palette"
              onClick={() => {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
              }}
              className="rs-pressable hidden sm:inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-bg)] px-2.5 text-xs font-medium text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Jump</span>
              <kbd className="rounded bg-[var(--rs-surface-muted)] px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>
          </div>
        </header>

        {/* Compact phone-only demo notice strip */}
        <div className="sm:hidden border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)]/60 px-4 py-1 text-[11px] text-[var(--rs-text-muted)] truncate">
          {tBrand('demoWorkspace')}
        </div>

        <main className="flex-1 min-w-0 p-4 lg:p-6 pb-safe">{children}</main>
      </div>
      <GovCommandPalette />
    </div>
  );
}
