'use client';

import { BudgetLine } from '@/lib/finance';
import { formatSGD } from '@/lib/finance';

// One budget group's progress. The bar turns red past 100 percent and amber once
// you are over 85, so the colour alone tells you whether to worry. Groups without a
// budget set just show the spend with a muted "no budget" note.
export default function BudgetProgressBar({ line }: { line: BudgetLine }) {
  const pct = line.pct ?? 0;
  const clamped = Math.min(pct, 100);

  const barColor = line.over
    ? 'bg-over-budget'
    : pct > 85
    ? 'bg-warning'
    : 'bg-on-track';

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink">{line.label}</span>
        <span className="tabular text-muted">
          {formatSGD(line.spent, false)}
          {line.budget ? (
            <>
              {' '}
              of {formatSGD(line.budget, false)}
              {line.over && <span className="ml-1 font-semibold text-over-budget">over</span>}
            </>
          ) : (
            <span className="ml-1 text-xs">no budget</span>
          )}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-border">
        {line.budget ? (
          <div
            className={`h-full rounded-full ${barColor} transition-all`}
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="h-full w-full rounded-full bg-border" />
        )}
      </div>
    </div>
  );
}
