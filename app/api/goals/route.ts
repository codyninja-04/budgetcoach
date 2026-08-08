import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Savings goals CRUD. Kept in one route file: list + create, plus edit/delete keyed
// by an id in the body/query. RLS scopes everything to the signed-in user.
export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', user.id)
    .order('is_achieved', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ goals: data });
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json();
  const target = Number(body.target_amount);
  if (!body.name || !Number.isFinite(target) || target <= 0) {
    return NextResponse.json({ error: 'name and a positive target are required' }, { status: 400 });
  }

  const row = {
    user_id: user.id,
    name: String(body.name).trim(),
    target_amount: Math.round(target),
    current_amount: Math.max(0, Math.round(Number(body.current_amount) || 0)),
    target_date: body.target_date || null,
    monthly_contribution: body.monthly_contribution
      ? Math.round(Number(body.monthly_contribution))
      : null,
    notes: typeof body.notes === 'string' ? body.notes : null,
  };

  const { data, error } = await supabase.from('savings_goals').insert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ goal: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const updates: Record<string, unknown> = {};
  for (const key of ['name', 'target_amount', 'current_amount', 'target_date', 'monthly_contribution', 'is_achieved', 'notes']) {
    if (key in body) updates[key] = body[key];
  }

  const { data, error } = await supabase
    .from('savings_goals')
    .update(updates)
    .eq('id', body.id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ goal: data });
}

export async function DELETE(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
