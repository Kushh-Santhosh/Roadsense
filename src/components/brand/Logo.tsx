import React from 'react';
import { cn } from '@/lib/utils';

export interface LogoProps {
  variant?: 'full' | 'compact' | 'icon-only';
  theme?: 'light' | 'dark' | 'auto';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const iconSizes: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
  xl: 'w-12 h-12',
};

const textSizes: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
  xl: 'text-3xl',
};

/**
 * RoadSense Brand Mark — exact SVG geometry preserved from v1-prototype.
 * Do not redraw, recolor, or animate the vector paths.
 */
export function Logo({
  variant = 'full',
  theme = 'auto',
  size = 'md',
  className,
}: LogoProps) {
  const renderMark = (isDark: boolean, visibilityClass?: string) => (
    <svg
      className={cn(iconSizes[size], 'shrink-0', visibilityClass)}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="6"
        y="6"
        width="88"
        height="88"
        rx="24"
        fill={isDark ? '#F8FAFC' : '#142536'}
      />
      <path
        d="M26 78V42C26 30.9543 34.9543 22 46 22H54C65.0457 22 74 30.9543 74 42C74 53.0457 65.0457 62 54 62H42"
        stroke={isDark ? '#E2E8F0' : '#2A3D52'}
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M26 78V42C26 30.9543 34.9543 22 46 22H54C65.0457 22 74 30.9543 74 42C74 53.0457 65.0457 62 54 62H40L68 78"
        stroke={isDark ? '#142536' : '#F8FAFC'}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M26 74V56M26 44C26 34.5 32 28 42 28M54 28C62 28 67 34 67 42C67 50 62 56 54 56M46 62L62 72"
        stroke="#F28C28"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="22" r="4.5" fill="#F28C28" />
      <circle cx="50" cy="22" r="2" fill={isDark ? '#142536' : '#FFFFFF'} />
    </svg>
  );

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {theme === 'auto' ? (
        <>
          {renderMark(false, 'block dark:hidden')}
          {renderMark(true, 'hidden dark:block')}
        </>
      ) : (
        renderMark(theme === 'dark')
      )}

      {variant !== 'icon-only' && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'rs-brand-wordmark font-extrabold tracking-tight',
              textSizes[size],
              theme === 'dark'
                ? 'text-white'
                : theme === 'light'
                  ? 'text-[#142536]'
                  : 'text-[#142536] dark:text-white',
            )}
          >
            Road<span className="text-[#F28C28]">Sense</span>
          </span>
          {variant === 'full' && size !== 'sm' && (
            <span
              className={cn(
                'text-[10px] tracking-wide mt-0.5 font-semibold',
                theme === 'dark'
                  ? 'text-slate-300'
                  : theme === 'light'
                    ? 'text-[#526274]'
                    : 'text-[#526274] dark:text-slate-300',
              )}
            >
              Road Safety Intelligence
            </span>
          )}
        </div>
      )}
    </div>
  );
}
