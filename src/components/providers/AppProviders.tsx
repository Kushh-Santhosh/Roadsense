'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { ThemeProvider } from 'next-themes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { Toaster } from 'sonner';
import enMessages from '@/i18n/messages/en.json';
import knMessages from '@/i18n/messages/kn.json';

export type Locale = 'en' | 'kn';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  setLocale: () => {},
});

export function useAppLocale() {
  return useContext(LocaleContext);
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaContextValue {
  canInstall: boolean;
  isIosSafari: boolean;
  isStandalone: boolean;
  promptInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  canInstall: false,
  isIosSafari: false,
  isStandalone: false,
  promptInstall: async () => {},
});

export function usePwaInstall() {
  return useContext(PwaContext);
}

const messagesByLocale = {
  en: enMessages,
  kn: knMessages,
} as const;

const LOCALE_EVENT = 'roadsense:locale-change';

function subscribeLocale(cb: () => void) {
  window.addEventListener(LOCALE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(LOCALE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

function getLocaleSnapshot(): Locale {
  const saved = window.localStorage.getItem('roadsense_locale');
  return saved === 'kn' ? 'kn' : 'en';
}

function getServerLocaleSnapshot(): Locale {
  return 'en';
}

const emptySubscribe = () => () => {};

function getEnvSnapshot(): string {
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return `${isIos && isSafari && !standalone ? '1' : '0'}|${standalone ? '1' : '0'}`;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot,
  );

  const envFlags = useSyncExternalStore(
    emptySubscribe,
    getEnvSnapshot,
    () => '0|0',
  );
  const [iosFlag, standaloneFlag] = envFlags.split('|');

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setDeferredPrompt(null);
      setInstalledNow(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const setLocale = useCallback((next: Locale) => {
    window.localStorage.setItem('roadsense_locale', next);
    document.documentElement.lang = next;
    window.dispatchEvent(new Event(LOCALE_EVENT));
  }, []);

  const isStandalone = standaloneFlag === '1' || installedNow;
  const isIosSafari = iosFlag === '1' && !isStandalone;

  const pwaValue = useMemo<PwaContextValue>(
    () => ({
      canInstall: deferredPrompt !== null && !isStandalone,
      isIosSafari,
      isStandalone,
      promptInstall: async () => {
        if (!deferredPrompt) return;
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      },
    }),
    [deferredPrompt, isIosSafari, isStandalone],
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <LocaleContext.Provider value={{ locale, setLocale }}>
          <NextIntlClientProvider
            locale={locale}
            timeZone="Asia/Kolkata"
            messages={messagesByLocale[locale]}
          >
            <PwaContext.Provider value={pwaValue}>
              {children}
              <Toaster
                position="top-center"
                toastOptions={{
                  className:
                    'bg-[var(--rs-surface)] text-[var(--rs-text)] border border-[var(--rs-border)] shadow-[var(--rs-shadow-float)] rounded-xl',
                }}
              />
            </PwaContext.Provider>
          </NextIntlClientProvider>
        </LocaleContext.Provider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
