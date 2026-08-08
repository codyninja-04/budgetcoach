import {
  Expense,
  UserProfile,
  BudgetGroup,
  BUDGET_GROUPS,
  groupForCategory,
} from '@/lib/types';

// All date maths here uses the Singapore timezone conceptually. We format dates as
// YYYY-MM-DD strings to match the `date` columns in Postgres and avoid UTC drift
// from toISOString on local Date objects.
export function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function startOfMonth(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function daysInMonth(d = new Date()): number {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

// Monday-anchored week that contains `d`. Returns { start, end } as Date objects.
export function weekRange(d = new Date()): { start: Date; end: Date } {
  const day = d.getDay(); // 0 = Sunday
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMonday);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return { start, end };
}

export interface MonthStats {
  total_spent: number;
  by_category: Record<string, number>;
  by_group: Record<BudgetGroup, number>;
  days_elapsed: number;
  days_in_month: number;
  projected: number;
  transaction_count: number;
}

// Rolls a list of expenses up into the numbers the coach prompt and dashboard both
// need. `days_elapsed` is capped at the number of days in the month for months in
// the past that are fully complete.
export function computeMonthStats(expenses: Expense[], reference = new Date()): MonthStats {
  const total_spent = expenses.reduce((s, e) => s + Number(e.amount), 0);

  const by_category: Record<string, number> = {};
  const by_group: Record<BudgetGroup, number> = {
    food: 0,
    transport: 0,
    shopping: 0,
    entertainment: 0,
    utilities: 0,
    other: 0,
  };

  for (const e of expenses) {
    by_category[e.category] = (by_category[e.category] || 0) + Number(e.amount);
    by_group[groupForCategory(e.category)] += Number(e.amount);
  }

  const dim = daysInMonth(reference);
  const days_elapsed = Math.min(reference.getDate(), dim);
  const projected = days_elapsed > 0 ? (total_spent / days_elapsed) * dim : 0;

  return {
    total_spent,
    by_category,
    by_group,
    days_elapsed,
    days_in_month: dim,
    projected,
    transaction_count: expenses.length,
  };
}

export interface BudgetLine {
  group: BudgetGroup;
  label: string;
  color: string;
  spent: number;
  budget: number | null;
  pct: number | null;
  over: boolean;
}

// Pairs each budget group with what has been spent this month, ready to render as
// progress bars. Groups with no budget set still show up so the user sees the spend.
export function buildBudgetLines(profile: UserProfile | null, stats: MonthStats): BudgetLine[] {
  return BUDGET_GROUPS.map(({ group, label, column, color }) => {
    const budget = (profile?.[column] as number | null) ?? null;
    const spent = stats.by_group[group] ?? 0;
    const pct = budget && budget > 0 ? Math.round((spent / budget) * 100) : null;
    return {
      group,
      label,
      color,
      spent,
      budget,
      pct,
      over: budget != null && budget > 0 && spent > budget,
    };
  });
}

export function formatSGD(amount: number, withCents = true): string {
  return new Intl.NumberFormat('en-SG', {
    style: 'currency',
    currency: 'SGD',
    minimumFractionDigits: withCents ? 2 : 0,
    maximumFractionDigits: withCents ? 2 : 0,
  }).format(amount);
}
