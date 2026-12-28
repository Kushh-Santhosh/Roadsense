'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Compass,
  Flag,
  Map,
  Navigation,
  Settings,
  Smartphone,
  User,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LocaleToggle } from '@/components/shared/LocaleToggle';
import { cn } from '@/lib/utils';

export function RiderShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations('nav');

  const mobileTabs = [
    { href: '/app', label: t('map'), Icon: Map, exact: true },
    { href: '/app/ride', label: t('ride'), Icon: Navigation, exact: false },
    { href: '/app/report', label: t('report'), Icon: Flag, exact: false, accent: true },
    { href: '/app/alerts', label: t('alerts'), Icon: Bell, exact: false },
    { href: '/app/me', label: t('me'), Icon: User, exact: false },
  ];

  const desktopLinks = [
    { href: '/app', label: t('map'), Icon: Map, exact: true },
    { href: '/app/route', label: t('route'), Icon: Compass, exact: false },
    { href: '/app/ride', label: t('ride'), Icon: Navigation, exact: false },
    { href: '/app/report', label: t('report'), Icon: Flag, exact: false, accent: true },
    { href: '/app/alerts', label: t('alerts'), Icon: Bell, exact: false },
    { href: '/app/reports', label: t('myReports'), Icon: Flag, exact: false },
    { href: '/app/devices', label: t('devices'), Icon: Smartphone, exact: false },
    { href: '/app/me', label: t('me'), Icon: User, exact: false },
    { href: '/app/settings', label: t('settings'), Icon: Settings, exact: false },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-dvh w-full bg-[var(--rs-bg)] text-[var(--rs-text)]">
      {/* Tablet & Desktop left navigation rail */}
      <aside
        aria-label="Rider navigation"
        className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col border-r border-[var(--rs-border)] bg-[var(--rs-surface)]"
      >
        <div className="flex h-16 items-center px-5 border-b border-[var(--rs-border)]">
          <Link href="/app" aria-label="RoadSense home">
            <Logo variant="compact" size="md" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {desktopLinks.map(({ href, label, Icon, exact, accent }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors duration-150',
                  accent && !active
                    ? 'bg-[var(--rs-orange)] text-[#142536] font-semibold hover:bg-[var(--rs-orange-hover)]'
                    : active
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

      {/* Main viewport */}
      <div className="flex flex-1 min-w-0 flex-col pb-[76px] md:pb-0">
        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Phone bottom tab bar */}
      <nav
        aria-label="Primary rider navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[72px] items-center justify-around border-t border-[var(--rs-border)] bg-[var(--rs-surface)]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {mobileTabs.map(({ href, label, Icon, exact, accent }) => {
          const active = isActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-12 min-w-14 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-semibold transition-colors duration-150',
                accent
                  ? 'bg-[var(--rs-orange)] text-[#142536] px-3.5 shadow-xs'
                  : active
                    ? 'text-[var(--rs-orange)]'
                    : 'text-[var(--rs-text-muted)]',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
