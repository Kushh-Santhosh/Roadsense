import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const DEMO_ACCOUNTS = {
  rider: {
    email: 'ananya.rider@demo.roadsense.app',
    redirect: '/app',
  },
  ward_engineer: {
    email: 'ae.koramangala@demo.roadsense.app',
    redirect: '/gov',
  },
  division_head: {
    email: 'ee.south@demo.roadsense.app',
    redirect: '/gov',
  },
  corporation_admin: {
    email: 'comm.south@demo.roadsense.app',
    redirect: '/gov',
  },
  field_engineer: {
    email: 'field.south@demo.roadsense.app',
    redirect: '/gov/field',
  },
  platform_admin: {
    email: 'admin@roadsense.local',
    redirect: '/admin',
  },
} as const;

type DemoRoleKey = keyof typeof DEMO_ACCOUNTS;

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') {
    return NextResponse.json({ error: 'Demo mode is disabled.' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { role?: string };
  const roleKey = body.role as DemoRoleKey | undefined;
  if (!roleKey || !(roleKey in DEMO_ACCOUNTS)) {
    return NextResponse.json({ error: 'Invalid demo role.' }, { status: 400 });
  }

  const account = DEMO_ACCOUNTS[roleKey];
  const password = process.env.DEMO_SEED_PASSWORD || 'RoadSenseDemo2026!';

  const supabase = await createServerSupabaseClient();
  let { error } = await supabase.auth.signInWithPassword({
    email: account.email,
    password,
  });

  // Fallback check if demo user hasn't been created yet
  if (error) {
    try {
      const admin = createAdminSupabaseClient();
      const { data: list } = await admin.auth.admin.listUsers();
      const found = list?.users.find((u) => u.email === account.email);
      if (found) {
        await admin.auth.admin.updateUserById(found.id, { password });
        ({ error } = await supabase.auth.signInWithPassword({
          email: account.email,
          password,
        }));
      }
    } catch {
      // Leave original error
    }
  }

  if (error) {
    return NextResponse.json(
      { error: `Could not sign into demo account (${error.message}). Run npm run seed:demo first.` },
      { status: 500 },
    );
  }

  return NextResponse.json({ redirect: account.redirect });
}
