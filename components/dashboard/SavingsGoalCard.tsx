'use client';

import { SavingsGoal } from '@/lib/types';
import { formatSGD } from '@/lib/finance';

// Compact progress card for a single savings goal. When a monthly contribution is
// set we estimate how many months are left, which turns an abstract target into a
// concrete "done by" feeling that keeps people motivated.
export default function SavingsGoalCard({ goal }: { goal: SavingsGoal }) {
  const pct =
    goal.target_amount > 0
      ? Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100))
      : 0;

  const remaining = Math.max(0, goal.target_amount - goal.current_amount);
  const monthsLeft =
    goal.monthly_contribution && goal.monthly_contribution > 0 && remaining > 0
      ? Math.ceil(remaining / goal.monthly_contribution)
      : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-ink">🎯 {goal.name}</span>
        {goal.is_achieved || pct >= 100 ? (
          <span className="rounded-full bg-on-track/10 px-2 py-0.5 text-xs font-semibold text-on-track">
            Reached
          </span>
        ) : (
          <span className="text-sm font-semibold tabular text-primary">{pct}%</span>
        )}
      </div>

      <p className="mt-1 text-sm tabular text-muted">
        {formatSGD(goal.current_amount, false)} of {formatSGD(goal.target_amount, false)} saved
      </p>

      <div className="mt-2 h-2 overflow-hidden rounded-full bg-border">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>

      {monthsLeft !== null && (
        <p className="mt-2 text-xs text-muted">
          At {formatSGD(goal.monthly_contribution!, false)}/month, done in about {monthsLeft}{' '}
          {monthsLeft === 1 ? 'month' : 'months'}.
        </p>
      )}
    </div>
  );
}
