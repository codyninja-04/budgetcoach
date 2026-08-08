import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Whitelist of columns a user is allowed to write to their own profile. We never
// trust the client to send arbitrary keys straight into the update.
const ALLOWED = new Set([
  'display_name',
  'monthly_income',
  'budget_food',
  'budget_transport',
  'budget_shopping',
  'budget_entertainment',
  'budget_utilities',
  'budget_other',
  'monthly_savings_target',
  'employment_status',
  'living_situation',
  'has_dependents',
  'telegram_chat_id',
  'daily_nudge_enabled',
  'daily_nudge_time',
  'weekly_report_day',
  'onboarding_complete',
]);

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}

export async function PATCH(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json();
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const [key, value] of Object.entries(body)) {
    if (ALLOWED.has(key)) updates[key] = value;
  }

  // Upsert keeps this working even if the signup trigger has not created the row
  // yet (for example a user created before the trigger existed).
  const { data, error } = await supabase
    .from('user_profiles')
    .upsert({ user_id: user.id, ...updates }, { onConflict: 'user_id' })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}
