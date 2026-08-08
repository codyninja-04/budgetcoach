'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Expense, categoryEmoji, categoryLabel } from '@/lib/types';
import { formatSGD } from '@/lib/finance';

// A simple, deletable list of transactions. Used on the dashboard (recent) and the
// history page (a full month). Deletion is optimistic-ish: we remove after the API
// confirms, then refresh so any server-rendered totals recompute.
export default function ExpenseList({
  expenses,
  emptyLabel = 'Nothing logged here yet.',
}: {
  expenses: Expense[];
  emptyLabel?: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [removed, setRemoved] = useState<Set<string>>(new Set());

  async function remove(id: string) {
    setDeleting(id);
    const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
    setDeleting(null);
    if (res.ok) {
      setRemoved((prev) => new Set(prev).add(id));
      router.refresh();
    }
  }

  const visible = expenses.filter((e) => !removed.has(e.id));

  if (visible.length === 0) {
    return <p className="py-8 text-center text-sm text-muted">{emptyLabel}</p>;
  }

  return (
    <ul className="divide-y divide-border">
      {visible.map((e) => (
        <li key={e.id} className="flex items-center gap-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background text-lg">
            {categoryEmoji(e.category)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{e.description}</p>
            <p className="text-xs text-muted">
              {categoryLabel(e.category)} · {e.expense_date}
            </p>
          </div>
          <span className="tabular text-sm font-semibold text-ink">
            {formatSGD(Number(e.amount))}
          </span>
          <button
            onClick={() => remove(e.id)}
            disabled={deleting === e.id}
            className="ml-1 rounded-md px-2 py-1 text-xs text-muted transition hover:text-over-budget disabled:opacity-50"
            aria-label="Delete expense"
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}
