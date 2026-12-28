import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Noto_Sans_Kannada } from 'next/font/google';
import { AppProviders } from '@/components/providers/AppProviders';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
});

const notoKannada = Noto_Sans_Kannada({
  variable: '--font-kannada',
  subsets: ['kannada'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'RoadSense — Know the road before it surprises you',
    template: '%s · RoadSense',
  },
  description:
    'Community road-hazard reporting and early-warning platform for Bengaluru riders and city road engineers.',
  applicationName: 'RoadSense',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'RoadSense',
  },
  icons: {
    icon: [
      { url: '/brand/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#142536' },
    { media: '(prefers-color-scheme: dark)', color: '#0A121B' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoKannada.variable}`}
    >
      <body className="min-h-dvh bg-[var(--rs-bg)] text-[var(--rs-text)] antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
