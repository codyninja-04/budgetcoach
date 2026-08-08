'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SavingsGoal } from '@/lib/types';
import { formatSGD } from '@/lib/finance';

// Full goals CRUD screen. Kept deliberately plain: a list of progress cards, each
// with a quick "add to savings" stepper, plus a collapsible new-goal form. Editing
// a goal's target is rare enough that we let people delete and re-add instead of
// building a full edit modal.
export default function GoalsManager({ initialGoals }: { initialGoals: SavingsGoal[] }) {
  const router = useRouter();
  const [goals, setGoals] = useState<SavingsGoal[]>(initialGoals);
  const [showForm, setShowForm] = useState(initialGoals.length === 0);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');
  const [monthly, setMonthly] = useState('');
  const [targetDate, setTargetDate] = useState('');

  async function refresh() {
    const res = await fetch('/api/goals');
    if (res.ok) {
      const { goals } = await res.json();
      setGoals(goals);
    }
    router.refresh();
  }

  async function createGoal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        target_amount: Number(target),
        current_amount: Number(current) || 0,
        monthly_contribution: monthly ? Number(monthly) : null,
        target_date: targetDate || null,
      }),
    });
    setBusy(false);
    if (res.ok) {
      setName('');
      setTarget('');
      setCurrent('');
      setMonthly('');
      setTargetDate('');
      setShowForm(false);
      refresh();
    }
  }

  async function addToGoal(goal: SavingsGoal, delta: number) {
    const next = Math.max(0, goal.current_amount + delta);
    setGoals((prev) =>
      prev.map((g) => (g.id === goal.id ? { ...g, current_amount: next } : g))
    );
    await fetch('/api/goals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: goal.id,
        current_amount: next,
        is_achieved: next >= goal.target_amount,
      }),
    });
    refresh();
  }

  async function deleteGoal(id: string) {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    await fetch(`/api/goals?id=${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div className="space-y-4 px-4 py-4">
      {goals.map((goal) => {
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
          <div key={goal.id} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-ink">🎯 {goal.name}</p>
                <p className="mt-0.5 text-sm tabular text-muted">
                  {formatSGD(goal.current_amount, false)} of {formatSGD(goal.target_amount, false)}
                </p>
              </div>
              <button
                onClick={() => deleteGoal(goal.id)}
                className="text-xs text-muted transition hover:text-over-budget"
              >
                Delete
              </button>
            </div>

            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
            </div>

            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-primary">{pct}%</span>
              {monthsLeft !== null && (
                <span className="text-xs text-muted">~{monthsLeft} months to go</span>
              )}
              {pct >= 100 && (
                <span className="text-xs font-semibold text-on-track">Reached 🎉</span>
              )}
            </div>

            <div className="mt-3 flex gap-2">
              {[50, 100, 200].map((amt) => (
                <button
                  key={amt}
                  onClick={() => addToGoal(goal, amt)}
                  className="flex-1 rounded-lg border border-border bg-white px-2 py-1.5 text-sm font-medium text-ink transition hover:border-primary hover:text-primary"
                >
                  + ${amt}
                </button>
              ))}
              <button
                onClick={() => addToGoal(goal, -50)}
                className="rounded-lg border border-border bg-white px-2 py-1.5 text-sm font-medium text-muted transition hover:text-over-budget"
              >
                - $50
              </button>
            </div>
          </div>
        );
      })}

      {showForm ? (
        <form onSubmit={createGoal} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <p className="mb-3 font-semibold text-ink">New savings goal</p>
          <div className="space-y-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="What are you saving for? e.g. Japan trip"
              className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            <div className="flex gap-2">
              <input
                required
                inputMode="numeric"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Target $"
                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              <input
                inputMode="numeric"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                placeholder="Saved so far $"
                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
            </div>
            <div className="flex gap-2">
              <input
                inputMode="numeric"
                value={monthly}
                onChange={(e) => setMonthly(e.target.value)}
                placeholder="Monthly $ (optional)"
                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-muted outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Create goal'}
            </button>
            {goals.length > 0 && (
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-ink"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full rounded-2xl border border-dashed border-primary/40 bg-surface py-3 text-sm font-semibold text-primary transition hover:bg-primary/5"
        >
          + Add a goal
        </button>
      )}
    </div>
  );
}
