import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

const DEMO_ENABLED = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

function isPublicPath(pathname: string): boolean {
  if (
    pathname === '/' ||
    pathname === '/privacy' ||
    pathname === '/terms' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/sw.js' ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/auth/') ||
    pathname.startsWith('/icons/') ||
    pathname.startsWith('/brand/') ||
    pathname.startsWith('/api/public/') ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next/')
  ) {
    return true;
  }

  if (DEMO_ENABLED && (pathname === '/demo' || pathname.startsWith('/api/demo/'))) {
    return true;
  }

  return false;
}

const OFFICER_INACTIVITY_MS = 12 * 60 * 60 * 1000; // 12 hours
const OFFICER_COOKIE = 'rs_officer_last_active';

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    const redirectUrl = new URL('/', request.url);
    redirectUrl.searchParams.set('next', pathname + search);
    return NextResponse.redirect(redirectUrl);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const redirectUrl = new URL('/', request.url);
    redirectUrl.searchParams.set('next', pathname + search);
    return NextResponse.redirect(redirectUrl);
  }

  // Enforce officer/admin session inactivity & MFA gate on /gov/* and /admin/*
  const isOfficerRoute = pathname.startsWith('/gov') || pathname.startsWith('/admin');
  if (isOfficerRoute) {
    const lastActiveRaw = request.cookies.get(OFFICER_COOKIE)?.value;
    const now = Date.now();
    if (lastActiveRaw && now - Number(lastActiveRaw) > OFFICER_INACTIVITY_MS) {
      await supabase.auth.signOut();
      const redirectUrl = new URL('/', request.url);
      redirectUrl.searchParams.set('reason', 'session_expired');
      redirectUrl.searchParams.set('next', pathname + search);
      const res = NextResponse.redirect(redirectUrl);
      res.cookies.delete(OFFICER_COOKIE);
      return res;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('platform_role, is_demo')
      .eq('id', user.id)
      .maybeSingle();

    const isDemoUser = Boolean(profile?.is_demo);
    const isAdmin = profile?.platform_role === 'platform_admin';

    if (pathname.startsWith('/admin') && !isAdmin) {
      return NextResponse.redirect(new URL('/app', request.url));
    }

    if (pathname.startsWith('/gov')) {
      const { data: jurisdictions } = await supabase
        .from('officer_jurisdictions')
        .select('role')
        .eq('officer_id', user.id)
        .eq('active', true);

      if (!isAdmin && (!jurisdictions || jurisdictions.length === 0)) {
        return NextResponse.redirect(new URL('/app?notice=officer_only', request.url));
      }
    }

    // Require TOTP MFA (aal2) for non-demo officers & platform admins
    if (!isDemoUser && !(DEMO_ENABLED && user.email === 'admin@roadsense.local')) {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel !== 'aal2') {
        const mfaUrl = new URL('/auth/mfa', request.url);
        mfaUrl.searchParams.set('next', pathname + search);
        return NextResponse.redirect(mfaUrl);
      }
    }

    response.cookies.set(OFFICER_COOKIE, String(now), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)',
  ],
};
