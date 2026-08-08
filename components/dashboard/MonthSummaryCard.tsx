'use client';

import { formatSGD, MonthStats } from '@/lib/finance';

// The top-of-dashboard greeting card. Leads with the number that matters (spent so
// far) and the projected month-end total so people see where they are heading, not
// just where they are.
export default function MonthSummaryCard({
  name,
  stats,
  totalBudget,
}: {
  name: string;
  stats: MonthStats;
  totalBudget: number | null;
}) {
  const onTrack = totalBudget ? stats.projected <= totalBudget : null;

  return (
    <div className="rounded-2xl bg-primary p-5 text-white shadow-sm">
      <p className="text-sm opacity-90">Hey {name},</p>
      <p className="mt-1 text-3xl font-bold tabular">{formatSGD(stats.total_spent, false)}</p>
      <p className="text-sm opacity-90">
        spent so far this month across {stats.transaction_count} transactions
      </p>

      <div className="mt-4 flex items-center gap-4 border-t border-white/20 pt-3 text-sm">
        <div>
          <p className="opacity-80">Projected month-end</p>
          <p className="font-semibold tabular">~{formatSGD(stats.projected, false)}</p>
        </div>
        {totalBudget != null && (
          <div>
            <p className="opacity-80">Total budget</p>
            <p className="font-semibold tabular">{formatSGD(totalBudget, false)}</p>
          </div>
        )}
      </div>

      {onTrack !== null && (
        <div
          className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
            onTrack ? 'bg-white/20' : 'bg-over-budget'
          }`}
        >
          {onTrack ? '✅ On track for the month' : '⚠️ Trending over budget'}
        </div>
      )}
    </div>
  );
}
