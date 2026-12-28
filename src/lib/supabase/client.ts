import { createBrowserClient } from '@supabase/ssr';

/**
 * Resolves the Supabase URL safely for both localhost desktop and real phones
 * connecting over Wi-Fi HTTPS (via the /sb/* Next.js rewrite proxy).
 */
export function resolveBrowserSupabaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!configured) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Configure .env.local first.',
    );
  }

  if (typeof window !== 'undefined') {
    const isLocalConfig =
      configured.includes('127.0.0.1') || configured.includes('localhost');
    const isRemoteHost =
      window.location.hostname !== '127.0.0.1' &&
      window.location.hostname !== 'localhost';
    if (isLocalConfig && isRemoteHost) {
      return `${window.location.origin}/sb`;
    }
  }

  return configured;
}

export function createClient() {
  const url = resolveBrowserSupabaseUrl();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Configure .env.local first.',
    );
  }

  return createBrowserClient(url, anonKey);
}
