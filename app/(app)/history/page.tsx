import { createClient } from '@/lib/supabase/server';
import { Expense } from '@/lib/types';
import { formatSGD } from '@/lib/finance';
import ExpenseList from '@/components/expenses/ExpenseList';

export const dynamic = 'force-dynamic';

// Past months view. We pull every expense once and group by the stored
// expense_month, so each section is a month with its total and full transaction
// list. Newest month first.
export default async function HistoryPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('expenses')
    .select('*')
    .eq('user_id', user!.id)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });

  const expenses = (data ?? []) as Expense[];

  // Group into an ordered map keyed by expense_month.
  const groups = new Map<string, Expense[]>();
  for (const e of expenses) {
    const key = e.expense_month;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(e);
  }

  const months = Array.from(groups.entries());

  function monthLabel(monthKey: string): string {
    const d = new Date(monthKey);
    return d.toLocaleDateString('en-SG', { month: 'long', year: 'numeric' });
  }

  return (
    <div className="space-y-5 px-4 py-4">
      {months.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
          No history yet. Once you start logging expenses in Chat, your months will
          show up here.
        </div>
      ) : (
        months.map(([monthKey, rows]) => {
          const total = rows.reduce((s, e) => s + Number(e.amount), 0);
          return (
            <section key={monthKey} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold text-ink">{monthLabel(monthKey)}</h2>
                <span className="tabular text-sm font-semibold text-primary">
                  {formatSGD(total, false)}
                </span>
              </div>
              <ExpenseList expenses={rows} />
            </section>
          );
        })
      )}
    </div>
  );
}
