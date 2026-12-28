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

  const links = [
    { href: '/gov', label: t('overview'), Icon: LayoutDashboard, exact: true },
    { href: '/gov/queue', label: t('queue'), Icon: ClipboardList, exact: false },
    { href: '/gov/map', label: t('map'), Icon: Map, exact: false },
    { href: '/gov/work-orders', label: t('workOrders'), Icon: Kanban, exact: false },
    { href: '/gov/field', label: t('field'), Icon: HardHat, exact: false },
    { href: '/gov/analytics', label: t('analytics'), Icon: BarChart3, exact: false },
    { href: '/gov/team', label: t('team'), Icon: Users, exact: false },
    { href: '/gov/profile', label: t('profile'), Icon: UserCheck, exact: false },
    { href: '/gov/settings', label: t('settings'), Icon: Settings, exact: false },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-dvh w-full bg-[var(--rs-bg)] text-[var(--rs-text)]">
      {/* Desktop sidebar */}
      <aside
        aria-label="Government portal navigation"
        className="hidden lg:flex lg:w-64 shrink-0 flex-col border-r border-[var(--rs-border)] bg-[var(--rs-surface)]"
      >
        <div className="flex h-16 items-center px-5 border-b border-[var(--rs-border)]">
          <Link href="/gov" aria-label="RoadSense City Portal">
            <Logo variant="compact" size="md" />
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {links.map(({ href, label, Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors duration-150',
                  active
                    ? 'bg-[var(--rs-navy)] text-white dark:bg-[var(--rs-surface-muted)] dark:text-white'
                    : 'text-[var(--rs-text-muted)] hover:bg-[var(--rs-surface-muted)] hover:text-[var(--rs-text)]',
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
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
            className="fixed inset-0 bg-black/40"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--rs-surface)] border-r border-[var(--rs-border)]">
            <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--rs-border)]">
              <Logo variant="compact" size="sm" />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-[var(--rs-text-muted)] hover:bg-[var(--rs-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {links.map(({ href, label, Icon, exact }) => {
                const active = isActive(href, exact);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium',
                      active
                        ? 'bg-[var(--rs-navy)] text-white dark:bg-[var(--rs-surface-muted)]'
                        : 'text-[var(--rs-text-muted)] hover:bg-[var(--rs-surface-muted)]',
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[var(--rs-border)] p-3 flex items-center justify-between gap-2">
              <LocaleToggle />
              <ThemeToggle />
            </div>
          </aside>
        </div>
      )}

      {/* Main operations column */}
      <div className="flex flex-1 min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-[var(--rs-border)] bg-[var(--rs-surface)]/95 px-4 py-2 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--rs-border)] text-[var(--rs-text)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--rs-text)]">
                Bengaluru City Operations
              </p>
              <p className="truncate text-xs text-[var(--rs-text-muted)]">
                {tBrand('demoWorkspace')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--rs-text-muted)]">
              Demo workspace
            </span>
            <button
              type="button"
              aria-label="Quick jump command palette"
              className="hidden sm:inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3 text-xs font-medium text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Jump to ward or hazard</span>
              <kbd className="rounded border border-[var(--rs-border)] bg-[var(--rs-surface)] px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 lg:p-6">{children}</main>
      </div>
      <GovCommandPalette />
    </div>
  );
}
