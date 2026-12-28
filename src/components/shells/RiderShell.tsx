'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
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
import { SPRING_SNAPPY } from '@/components/ui/MotionPrimitives';
import { cn } from '@/lib/utils';

/**
 * Full-bleed Apple Maps-inspired Rider shell.
 * - On phone: floating frosted bottom dock above safe-area inset (hidden on camera report & active ride).
 * - On tablet/desktop: edge-to-edge on /app and /app/route (map canvas fills viewport), sleek rail on inner pages.
 */
export function RiderShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations('nav');

  const isImmersive =
    pathname === '/app/report' ||
    pathname.startsWith('/app/report/') ||
    pathname === '/app/ride';
  const isMapHome = pathname === '/app' || pathname === '/app/route';

  const mobileTabs = [
    { href: '/app', label: t('map'), Icon: Map, exact: true },
    { href: '/app/route', label: t('route'), Icon: Compass, exact: false },
    { href: '/app/ride', label: t('ride'), Icon: Navigation, exact: false },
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
      {/* Desktop/Tablet navigation rail (compact floating rail style on map screens) */}
      {!isImmersive && (
        <aside
          aria-label="Rider navigation"
          className={cn(
            'hidden md:flex shrink-0 flex-col bg-[var(--rs-surface)] border-r border-[var(--rs-border)] z-30',
            isMapHome ? 'md:w-[76px] lg:w-[80px] items-center' : 'md:w-[228px]',
          )}
        >
          <div
            className={cn(
              'flex h-16 items-center border-b border-[var(--rs-border)] w-full',
              isMapHome ? 'justify-center px-2' : 'px-5',
            )}
          >
            <Link href="/app" aria-label="RoadSense home" className="rs-pressable">
              {isMapHome ? (
                <Logo variant="icon-only" size="md" />
              ) : (
                <Logo variant="compact" size="md" />
              )}
            </Link>
          </div>

          <nav
            className={cn(
              'flex-1 overflow-y-auto py-3 space-y-1 w-full',
              isMapHome ? 'px-2 flex flex-col items-center' : 'px-3',
            )}
          >
            {desktopLinks.map(({ href, label, Icon, exact, accent }) => {
              const active = isActive(href, exact);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  title={isMapHome ? label : undefined}
                  className={cn(
                    'rs-pressable relative flex items-center rounded-xl text-[13px] font-medium transition-colors duration-150',
                    isMapHome
                      ? 'h-12 w-12 flex-col justify-center gap-0.5'
                      : 'min-h-10 gap-2.5 px-3 w-full',
                    accent && !active
                      ? 'bg-[var(--rs-orange)] text-[#142536] font-semibold hover:bg-[var(--rs-orange-hover)]'
                      : active
                        ? 'text-[var(--rs-text)] font-semibold'
                        : 'text-[var(--rs-text-muted)] hover:bg-[var(--rs-surface-muted)] hover:text-[var(--rs-text)]',
                  )}
                >
                  {active && !accent && (
                    <motion.span
                      layoutId="rider-rail-active"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-xl bg-[var(--rs-surface-muted)]"
                    />
                  )}
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.75} aria-hidden="true" />
                  {isMapHome ? (
                    <span className="text-[10px] leading-none font-medium">{label}</span>
                  ) : (
                    <span>{label}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          {!isMapHome && (
            <div className="border-t border-[var(--rs-border)] p-3 flex items-center justify-between gap-2 w-full">
              <LocaleToggle />
              <ThemeToggle />
            </div>
          )}
        </aside>
      )}

      {/* Main full-bleed viewport */}
      <div className={cn('flex flex-1 min-w-0 flex-col', !isImmersive && !isMapHome && 'pb-24 md:pb-0')}>
        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Phone floating translucent bottom dock (Apple Maps style) */}
      {!isImmersive && !isMapHome && (
        <nav
          aria-label="Primary rider navigation"
          className="fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),10px)] z-40 flex h-[62px] items-center justify-around rounded-full rs-material shadow-[var(--rs-shadow-float)] px-1.5 md:hidden"
        >
          {mobileTabs.map(({ href, label, Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rs-pressable relative z-0 flex h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-full px-2.5 text-[10px] font-semibold',
                  active ? 'text-[var(--rs-orange-ink)]' : 'text-[var(--rs-text-muted)]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-full bg-[var(--rs-surface-muted)]"
                  />
                )}
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.75} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
