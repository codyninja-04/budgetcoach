import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ALL_CATEGORIES, ExpenseCategory } from '@/lib/types';

// GET /api/expenses?month=YYYY-MM-01  -> list expenses, newest first
// Defaults to the current month when no month is supplied.
export async function GET(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get('month');

  let query = supabase
    .from('expenses')
    .select('*')
    .eq('user_id', user.id)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (month) query = query.eq('expense_month', month);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ expenses: data });
}

function isCategory(v: unknown): v is ExpenseCategory {
  return typeof v === 'string' && (ALL_CATEGORIES as string[]).includes(v);
}

// POST /api/expenses -> create one expense (chat confirm or manual add)
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json();
  const amount = Number(body.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'amount must be a positive number' }, { status: 400 });
  }
  if (!body.description || typeof body.description !== 'string') {
    return NextResponse.json({ error: 'description is required' }, { status: 400 });
  }

  const row = {
    user_id: user.id,
    amount,
    description: body.description.trim(),
    merchant: typeof body.merchant === 'string' ? body.merchant.trim() : null,
    category: isCategory(body.category) ? body.category : 'other',
    expense_date: body.expense_date || new Date().toISOString().slice(0, 10),
    logged_via: ['chat', 'manual', 'csv_import'].includes(body.logged_via)
      ? body.logged_via
      : 'manual',
    ai_extracted: Boolean(body.ai_extracted),
    ai_confidence: ['high', 'medium', 'low'].includes(body.ai_confidence)
      ? body.ai_confidence
      : null,
    notes: typeof body.notes === 'string' ? body.notes : null,
    is_recurring: Boolean(body.is_recurring),
  };

  const { data, error } = await supabase.from('expenses').insert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ expense: data }, { status: 201 });
}
