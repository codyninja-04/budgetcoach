'use client';

import { useState } from 'react';
import {
  ExtractedExpense,
  ExpenseCategory,
  ALL_CATEGORIES,
  categoryLabel,
  categoryEmoji,
} from '@/lib/types';
import { formatSGD } from '@/lib/finance';

export type CardStatus = 'pending' | 'confirmed' | 'dismissed' | 'saving';

// The card that slides in when the coach extracts a spend from a message. The user
// confirms it (writes to the db), tweaks the amount/category first, or dismisses it.
// This is the single most-used interaction in the app, so it stays to two taps.
export default function ExpenseConfirmCard({
  expense,
  status,
  onConfirm,
  onDismiss,
}: {
  expense: ExtractedExpense;
  status: CardStatus;
  onConfirm: (edited: ExtractedExpense) => void;
  onDismiss: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(String(expense.amount));
  const [description, setDescription] = useState(expense.description);
  const [category, setCategory] = useState<ExpenseCategory>(expense.category);

  if (status === 'dismissed') return null;

  if (status === 'confirmed') {
    return (
      <div className="slide-up ml-1 mt-1 flex items-center gap-2 rounded-xl border border-border bg-primary/5 px-3 py-2 text-sm text-primary">
        <span>✅</span>
        <span className="font-medium">
          Logged {description} — {formatSGD(Number(amount))}
        </span>
      </div>
    );
  }

  return (
    <div className="slide-up ml-1 mt-1 max-w-[85%] rounded-xl border border-border bg-surface p-3 shadow-sm">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        <span>💸</span> Logged expense
      </div>

      {editing ? (
        <div className="space-y-2">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-ink outline-none focus:border-primary"
            placeholder="Description"
          />
          <div className="flex gap-2">
            <div className="relative w-28">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted">
                $
              </span>
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-border bg-white py-1.5 pl-6 pr-2 text-sm tabular text-ink outline-none focus:border-primary"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="flex-1 rounded-lg border border-border bg-white px-2 py-1.5 text-sm text-ink outline-none focus:border-primary"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <>
          <div className="text-[15px] font-semibold text-ink">
            {description} — <span className="tabular">{formatSGD(Number(amount))}</span>
          </div>
          <div className="mt-0.5 text-sm text-muted">
            {categoryEmoji(category)} {categoryLabel(category)}
            {expense.confidence !== 'high' && (
              <span className="ml-2 rounded bg-warning/10 px-1.5 py-0.5 text-xs text-warning">
                low confidence, check this
              </span>
            )}
          </div>
        </>
      )}

      <div className="mt-3 flex gap-2">
        <button
          disabled={status === 'saving'}
          onClick={() => {
            const n = Number(amount);
            if (!Number.isFinite(n) || n <= 0) return;
            onConfirm({ amount: n, description: description.trim(), category, confidence: expense.confidence });
          }}
          className="flex-1 rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
        >
          {status === 'saving' ? 'Saving...' : '✓ Confirm'}
        </button>
        <button
          onClick={() => setEditing((v) => !v)}
          className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-background"
        >
          {editing ? 'Done' : '✎ Edit'}
        </button>
        <button
          onClick={onDismiss}
          className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-medium text-muted transition hover:bg-background"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
