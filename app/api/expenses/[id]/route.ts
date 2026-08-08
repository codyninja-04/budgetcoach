import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ALL_CATEGORIES } from '@/lib/types';

const EDITABLE = new Set([
  'amount',
  'description',
  'merchant',
  'category',
  'expense_date',
  'notes',
  'is_recurring',
]);

// PATCH /api/expenses/:id -> edit a single expense. RLS makes sure a user can only
// ever touch their own rows, but we still scope by user_id for defence in depth.
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json();
  const updates: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (!EDITABLE.has(key)) continue;
    if (key === 'amount') {
      const n = Number(value);
      if (!Number.isFinite(n) || n <= 0) {
        return NextResponse.json({ error: 'invalid amount' }, { status: 400 });
      }
      updates.amount = n;
    } else if (key === 'category') {
      if (!(ALL_CATEGORIES as string[]).includes(value as string)) {
        return NextResponse.json({ error: 'invalid category' }, { status: 400 });
      }
      updates.category = value;
    } else {
      updates[key] = value;
    }
  }

  const { data, error } = await supabase
    .from('expenses')
    .update(updates)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ expense: data });
}

// DELETE /api/expenses/:id
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
