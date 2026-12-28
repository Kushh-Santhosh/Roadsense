/**
 * Seeds fictional demo users, demo officers, and optionally the first platform admin
 * using the Supabase Service Role API.
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... ADMIN_EMAIL=owner@example.com npm run seed:demo
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.ADMIN_EMAIL;

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || 'RoadSenseDemo2026!';

interface DemoUserSpec {
  email: string;
  displayName: string;
  homeArea: string;
  platformRole: 'rider' | 'platform_admin';
  officer?: {
    designation: string;
    role: 'ward_engineer' | 'division_head' | 'corporation_admin' | 'field_engineer';
    wardSlug?: string;
    divisionId?: string;
    corporationId?: string;
  };
}

const DEMO_USERS: DemoUserSpec[] = [
  {
    email: 'ananya.rider@demo.roadsense.app',
    displayName: 'Ananya Rao (Demo Rider)',
    homeArea: 'Koramangala',
    platformRole: 'rider',
  },
  {
    email: 'karthik.rider@demo.roadsense.app',
    displayName: 'Karthik Gowda (Demo Rider)',
    homeArea: 'Indiranagar',
    platformRole: 'rider',
  },
  {
    email: 'meera.rider@demo.roadsense.app',
    displayName: 'Meera Nair (Demo Rider)',
    homeArea: 'Whitefield',
    platformRole: 'rider',
  },
  {
    email: 'ae.koramangala@demo.roadsense.app',
    displayName: 'Suresh Hegde (Demo AE)',
    homeArea: 'Koramangala',
    platformRole: 'rider',
    officer: {
      designation: 'Assistant Engineer, Koramangala Ward (Demo)',
      role: 'ward_engineer',
      wardSlug: 'koramangala',
    },
  },
  {
    email: 'ee.south@demo.roadsense.app',
    displayName: 'Kavitha Murthy (Demo EE)',
    homeArea: 'South Bengaluru',
    platformRole: 'rider',
    officer: {
      designation: 'Executive Engineer, South Division (Demo)',
      role: 'division_head',
      divisionId: '20000000-0000-4000-8000-000000000003',
    },
  },
  {
    email: 'comm.south@demo.roadsense.app',
    displayName: 'Rajeshwari Kulkarni (Demo Commissioner Office)',
    homeArea: 'Bengaluru South',
    platformRole: 'rider',
    officer: {
      designation: 'Chief Engineer, Bengaluru South City Corp (Demo)',
      role: 'corporation_admin',
      corporationId: '10000000-0000-4000-8000-000000000003',
    },
  },
  {
    email: 'field.south@demo.roadsense.app',
    displayName: 'Manjunath K (Demo Field Engineer)',
    homeArea: 'Koramangala',
    platformRole: 'rider',
    officer: {
      designation: 'Field Road Crew Supervisor (Demo)',
      role: 'field_engineer',
      wardSlug: 'koramangala',
    },
  },
];

async function upsertUser(spec: DemoUserSpec, isDemo: boolean) {
  const { data: listData } = await supabase.auth.admin.listUsers();
  let user = listData?.users.find((u) => u.email === spec.email);

  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: spec.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: spec.displayName, is_demo: isDemo },
    });
    if (error) throw error;
    user = data.user;
  }

  await supabase.from('profiles').upsert({
    id: user.id,
    display_name: spec.displayName,
    home_area: spec.homeArea,
    platform_role: spec.platformRole,
    onboarding_completed: true,
    is_demo: isDemo,
  });

  if (spec.officer) {
    await supabase.from('officers').upsert({
      id: user.id,
      designation: spec.officer.designation,
      office_address: 'Bengaluru Demo Municipal Office',
      show_contact_publicly: true,
      public_contact: 'demo-ward-desk@roadsense.app',
      is_demo: isDemo,
    });

    let wardId: string | null = null;
    if (spec.officer.wardSlug) {
      const { data: ward } = await supabase
        .from('wards')
        .select('id')
        .eq('slug', spec.officer.wardSlug)
        .single();
      wardId = ward?.id ?? null;
    }

    const { data: existingJurisdiction } = await supabase
      .from('officer_jurisdictions')
      .select('id')
      .eq('officer_id', user.id)
      .eq('role', spec.officer.role)
      .maybeSingle();

    if (!existingJurisdiction) {
      const { error: jErr } = await supabase.from('officer_jurisdictions').insert({
        officer_id: user.id,
        role: spec.officer.role,
        ward_id: wardId,
        division_id: spec.officer.divisionId ?? null,
        corporation_id: spec.officer.corporationId ?? null,
        active: true,
        is_demo: isDemo,
      });
      if (jErr) throw jErr;
    }
  }

  console.log(`Seeded user: ${spec.email} (${spec.officer?.role ?? spec.platformRole})`);
}

async function main() {
  for (const spec of DEMO_USERS) {
    await upsertUser(spec, true);
  }

  if (adminEmail) {
    await upsertUser(
      {
        email: adminEmail,
        displayName: 'RoadSense Platform Admin',
        homeArea: 'Bengaluru',
        platformRole: 'platform_admin',
      },
      false,
    );
  } else {
    console.log('Note: ADMIN_EMAIL not set; skipped creating real platform admin.');
  }

  console.log('Demo seed complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
