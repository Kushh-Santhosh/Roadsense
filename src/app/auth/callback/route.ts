import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextParam = searchParams.get('next');

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
        return NextResponse.redirect(`${origin}${nextParam}`);
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('platform_role, onboarding_completed')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile?.platform_role === 'platform_admin') {
        return NextResponse.redirect(`${origin}/admin`);
      }

      const { data: jurisdictions } = await supabase
        .from('officer_jurisdictions')
        .select('role')
        .eq('officer_id', data.user.id)
        .eq('active', true);

      if (jurisdictions && jurisdictions.length > 0) {
        return NextResponse.redirect(`${origin}/gov`);
      }

      if (!profile?.onboarding_completed) {
        return NextResponse.redirect(`${origin}/app/onboarding`);
      }

      return NextResponse.redirect(`${origin}/app`);
    }
  }

  return NextResponse.redirect(`${origin}/?error=auth_callback_failed`);
}
