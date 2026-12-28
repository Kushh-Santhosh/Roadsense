import type { NextConfig } from 'next';
import withSerwistInit from '@serwist/next';

const withSerwist = withSerwistInit({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
});

const localSupabaseUrl = process.env.SUPABASE_INTERNAL_URL || 'http://127.0.0.1:54321';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/sb/:path*',
        destination: `${localSupabaseUrl}/:path*`,
      },
    ];
  },
};

export default withSerwist(nextConfig);
