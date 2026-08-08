import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Expense, UserProfile, SavingsGoal } from '@/lib/types';
import {
  computeMonthStats,
  buildBudgetLines,
  startOfMonth,
  toDateString,
  daysInMonth,
} from '@/lib/finance';
import MonthSummaryCard from '@/components/dashboard/MonthSummaryCard';
import SpendingDonut from '@/components/dashboard/SpendingDonut';
import DailySpendChart from '@/components/dashboard/DailySpendChart';
import BudgetProgressBar from '@/components/dashboard/BudgetProgressBar';
import SavingsGoalCard from '@/components/dashboard/SavingsGoalCard';
import ExpenseList from '@/components/expenses/ExpenseList';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const monthStart = toDateString(startOfMonth());

  const [{ data: profileRow }, { data: expenseRows }, { data: goalRows }] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('user_id', user!.id).maybeSingle(),
    supabase
      .from('expenses')
      .select('*')
      .eq('user_id', user!.id)
      .gte('expense_date', monthStart)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', user!.id)
      .order('is_achieved', { ascending: true })
      .order('created_at', { ascending: false }),
  ]);

  const profile = (profileRow ?? null) as UserProfile | null;
  const expenses = (expenseRows ?? []) as Expense[];
  const goals = (goalRows ?? []) as SavingsGoal[];

  const stats = computeMonthStats(expenses);
  const budgetLines = buildBudgetLines(profile, stats);

  const totalBudget = budgetLines.reduce<number | null>(
    (sum, l) => (l.budget ? (sum ?? 0) + l.budget : sum),
    null
  );

  // Build the per-day series for the current month.
  const dim = daysInMonth();
  const daily: { day: string; amount: number }[] = Array.from({ length: dim }, (_, i) => ({
    day: String(i + 1),
    amount: 0,
  }));
  for (const e of expenses) {
    const d = new Date(e.expense_date).getDate();
    if (d >= 1 && d <= dim) daily[d - 1].amount += Number(e.amount);
  }

  return (
    <div className="space-y-5 px-4 py-4">
      <MonthSummaryCard
        name={profile?.display_name ?? 'friend'}
        stats={stats}
        totalBudget={totalBudget}
      />

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
          Where it went
        </h2>
        <SpendingDonut byGroup={stats.by_group} />
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Budgets
        </h2>
        <div className="space-y-3">
          {budgetLines.map((line) => (
            <BudgetProgressBar key={line.group} line={line} />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Daily spend
        </h2>
        <DailySpendChart data={daily} />
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Savings goals
          </h2>
          <Link href="/goals" className="text-sm font-semibold text-primary">
            Manage
          </Link>
        </div>
        {goals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-5 text-center text-sm text-muted">
            No goals yet. Set one on the Goals tab to start tracking.
          </div>
        ) : (
          <div className="space-y-3">
            {goals.slice(0, 3).map((g) => (
              <SavingsGoalCard key={g.id} goal={g} />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Recent transactions
          </h2>
          <Link href="/history" className="text-sm font-semibold text-primary">
            All months
          </Link>
        </div>
        <ExpenseList
          expenses={expenses.slice(0, 8)}
          emptyLabel="No expenses this month yet. Head to Chat and tell me what you spent."
        />
      </section>
    </div>
  );
}
