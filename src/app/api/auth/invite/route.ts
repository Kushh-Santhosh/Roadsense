import { NextResponse, type NextRequest } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.json({ error: 'Invite token is required.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: invite, error } = await admin
    .from('officer_invites')
    .select('id, email, designation, role, ward_id, division_id, corporation_id, accepted_at, expires_at')
    .eq('token', token)
    .maybeSingle();

  if (error || !invite) {
    return NextResponse.json({ error: 'Invite not found or invalid.' }, { status: 404 });
  }

  if (invite.accepted_at) {
    return NextResponse.json({ error: 'This invite has already been accepted.' }, { status: 409 });
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: 'This invite has expired.' }, { status: 410 });
  }

  let wardName: string | null = null;
  if (invite.ward_id) {
    const { data: w } = await admin.from('wards').select('name').eq('id', invite.ward_id).maybeSingle();
    wardName = w?.name ?? null;
  }

  return NextResponse.json({ invite: { ...invite, ward_name: wardName } });
}

export async function POST(request: NextRequest) {
  const { token } = (await request.json().catch(() => ({}))) as { token?: string };
  if (!token) {
    return NextResponse.json({ error: 'Invite token is required.' }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.json({ error: 'Sign in with your invited email first.' }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  const { data: invite } = await admin
    .from('officer_invites')
    .select('*')
    .eq('token', token)
    .maybeSingle();

  if (!invite || invite.accepted_at || new Date(invite.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: 'Invite is invalid or expired.' }, { status: 400 });
  }

  if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.json(
      { error: 'Please sign in with the exact email address listed on the invite.' },
      { status: 403 },
    );
  }

  if (invite.role === 'platform_admin') {
    await admin.from('profiles').update({ platform_role: 'platform_admin' }).eq('id', user.id);
  } else {
    await admin.from('officers').upsert({
      id: user.id,
      designation: invite.designation,
      is_demo: false,
    });
    await admin.from('officer_jurisdictions').insert({
      officer_id: user.id,
      role: invite.role,
      ward_id: invite.ward_id,
      division_id: invite.division_id,
      corporation_id: invite.corporation_id,
      active: true,
      is_demo: false,
    });
  }

  await admin
    .from('officer_invites')
    .update({ accepted_at: new Date().toISOString() })
    .eq('id', invite.id);

  return NextResponse.json({ redirect: '/auth/mfa?next=/gov' });
}
