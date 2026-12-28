import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.rpc('public_demo_preview');
    if (error) {
      return NextResponse.json({ hazards: [] });
    }
    return NextResponse.json({ hazards: data ?? [] });
  } catch {
    return NextResponse.json({ hazards: [] });
  }
}
