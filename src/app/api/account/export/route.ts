import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [profile, reports, places, routes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('hazard_reports').select('id, hazard_id, category, severity, created_at').eq('reporter_id', user.id),
    supabase.from('saved_places').select('id, name, address, created_at').eq('user_id', user.id),
    supabase.from('saved_routes').select('id, name, origin_name, destination_name, created_at').eq('user_id', user.id),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    email: user.email,
    profile: profile.data,
    reports: reports.data ?? [],
    savedPlaces: places.data ?? [],
    savedRoutes: routes.data ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="roadsense-my-data.json"',
    },
  });
}
