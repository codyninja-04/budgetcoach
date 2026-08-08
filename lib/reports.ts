import { SupabaseClient } from '@supabase/supabase-js';
import { generateWeeklyReport } from '@/lib/claude/weekly-report';
import { weekRange, startOfMonth, toDateString } from '@/lib/finance';
import { Expense, WeeklyReport } from '@/lib/types';

// Builds and stores a weekly report for one user, reusing the same Supabase client
// the caller already has (a user-scoped client for the API route, or the service
// client for the cron). Returns the saved row so callers can send it on Telegram.
export async function buildAndStoreWeeklyReport(
  supabase: SupabaseClient,
  userId: string,
  reference = new Date()
): Promise<WeeklyReport | null> {
  const { start, end } = weekRange(reference);
  const weekStart = toDateString(start);
  const weekEnd = toDateString(end);

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('display_name, monthly_income, budget_food, budget_transport, budget_shopping, budget_entertainment, budget_utilities, budget_other')
    .eq('user_id', userId)
    .maybeSingle();

  // This week's expenses.
  const { data: weekRows } = await supabase
    .from('expenses')
    .select('*')
    .eq('user_id', userId)
    .gte('expense_date', weekStart)
    .lte('expense_date', weekEnd);

  const weekExpenses = (weekRows ?? []) as Expense[];

  // Skip empty weeks entirely so we do not spam a "you spent $0" report.
  if (weekExpenses.length === 0) return null;

  // Last week's total for the comparison line.
  const prevStart = new Date(start);
  prevStart.setDate(prevStart.getDate() - 7);
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const { data: prevRows } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', userId)
    .gte('expense_date', toDateString(prevStart))
    .lte('expense_date', toDateString(prevEnd));
  const lastWeekTotal = (prevRows ?? []).reduce((s, e) => s + Number(e.amount), 0);

  // Month-to-date total.
  const { data: monthRows } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', userId)
    .gte('expense_date', toDateString(startOfMonth(reference)));
  const totalThisMonth = (monthRows ?? []).reduce((s, e) => s + Number(e.amount), 0);

  const monthBudget = profile
    ? [
        profile.budget_food,
        profile.budget_transport,
        profile.budget_shopping,
        profile.budget_entertainment,
        profile.budget_utilities,
        profile.budget_other,
      ].reduce<number | null>((sum, b) => (b ? (sum ?? 0) + b : sum), null)
    : null;

  const result = await generateWeeklyReport(
    {
      display_name: profile?.display_name ?? 'friend',
      monthly_income: profile?.monthly_income ?? null,
      budget_food: profile?.budget_food ?? null,
    },
    weekExpenses,
    totalThisMonth,
    prevRows && prevRows.length > 0 ? lastWeekTotal : null,
    monthBudget
  );

  const { data: saved, error } = await supabase
    .from('weekly_reports')
    .insert({
      user_id: userId,
      week_start: weekStart,
      week_end: weekEnd,
      total_spent: result.totalThisWeek,
      by_category: result.byCategory,
      report_markdown: result.markdown,
      coaching_insights: result.insights,
    })
    .select()
    .single();

  if (error) {
    console.error('failed to store weekly report', error);
    return null;
  }
  return saved as WeeklyReport;
}
