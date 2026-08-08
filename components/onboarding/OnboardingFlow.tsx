'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmploymentStatus, LivingSituation } from '@/lib/types';

// A light three-step onboarding. We ask only what makes the coaching land: who you
// are, your income and life setup, and rough monthly budgets. Everything is
// optional past the name so nobody bounces at the door. Budgets can be tuned later
// in settings.
type Step = 0 | 1 | 2;

const EMPLOYMENT: { value: EmploymentStatus; label: string }[] = [
  { value: 'employed', label: 'Employed' },
  { value: 'student', label: 'Student' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'unemployed', label: 'Between jobs' },
];

const LIVING: { value: LivingSituation; label: string }[] = [
  { value: 'with_parents', label: 'With parents' },
  { value: 'own_hdb', label: 'Own place' },
  { value: 'renting', label: 'Renting' },
  { value: 'dorm', label: 'Dorm / hostel' },
];

const BUDGET_FIELDS = [
  { key: 'budget_food', label: 'Food', placeholder: '400' },
  { key: 'budget_transport', label: 'Transport', placeholder: '150' },
  { key: 'budget_shopping', label: 'Shopping', placeholder: '200' },
  { key: 'budget_entertainment', label: 'Entertainment', placeholder: '150' },
  { key: 'budget_utilities', label: 'Utilities & home', placeholder: '250' },
  { key: 'budget_other', label: 'Other', placeholder: '150' },
] as const;

export default function OnboardingFlow({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(defaultName);
  const [income, setIncome] = useState('');
  const [savingsTarget, setSavingsTarget] = useState('');
  const [employment, setEmployment] = useState<EmploymentStatus | ''>('');
  const [living, setLiving] = useState<LivingSituation | ''>('');
  const [budgets, setBudgets] = useState<Record<string, string>>({});

  function num(v: string): number | null {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  }

  async function finish() {
    setSaving(true);
    setError(null);
    const payload: Record<string, unknown> = {
      display_name: name.trim() || 'friend',
      monthly_income: num(income),
      monthly_savings_target: num(savingsTarget),
      employment_status: employment || null,
      living_situation: living || null,
      onboarding_complete: true,
    };
    for (const f of BUDGET_FIELDS) payload[f.key] = num(budgets[f.key] ?? '');

    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      setSaving(false);
      setError('Something went wrong saving that. Try again?');
      return;
    }
    router.replace('/chat');
    router.refresh();
  }

  return (
    <main className="flex min-h-screen flex-col bg-background p-5">
      <div className="mx-auto w-full max-w-sm">
        {/* progress dots */}
        <div className="mb-6 flex items-center justify-center gap-2 pt-6">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? 'w-6 bg-primary' : 'w-1.5 bg-border'
              }`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="slide-up">
            <h1 className="text-2xl font-bold text-ink">Hey, I&apos;m BudgetCoach 👋</h1>
            <p className="mt-2 text-sm text-muted">
              I&apos;ll help you keep track of your money without the spreadsheets.
              First, what should I call you?
            </p>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-6 w-full rounded-xl border border-border bg-surface px-4 py-3 text-ink outline-none focus:border-primary"
            />
            <button
              onClick={() => setStep(1)}
              className="mt-6 w-full rounded-xl bg-primary px-4 py-3 font-semibold text-white transition hover:bg-primary-dark"
            >
              Next
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="slide-up">
            <h1 className="text-xl font-bold text-ink">A bit about your money</h1>
            <p className="mt-1 text-sm text-muted">
              All optional. It just helps me give advice that fits your life.
            </p>

            <label className="mt-5 block text-sm font-medium text-ink">
              Monthly income (SGD)
            </label>
            <input
              inputMode="numeric"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              placeholder="e.g. 3500"
              className="mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 text-ink outline-none focus:border-primary"
            />

            <label className="mt-4 block text-sm font-medium text-ink">
              Monthly savings target (SGD)
            </label>
            <input
              inputMode="numeric"
              value={savingsTarget}
              onChange={(e) => setSavingsTarget(e.target.value)}
              placeholder="e.g. 800"
              className="mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 text-ink outline-none focus:border-primary"
            />

            <p className="mt-5 text-sm font-medium text-ink">What do you do?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {EMPLOYMENT.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setEmployment(o.value)}
                  className={`rounded-xl border px-3 py-2 text-sm transition ${
                    employment === o.value
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-border bg-surface text-ink'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <p className="mt-5 text-sm font-medium text-ink">Where do you live?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {LIVING.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setLiving(o.value)}
                  className={`rounded-xl border px-3 py-2 text-sm transition ${
                    living === o.value
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-border bg-surface text-ink'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setStep(0)}
                className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 font-semibold text-ink"
              >
                Back
              </button>
              <button
                onClick={() => setStep(2)}
                className="flex-1 rounded-xl bg-primary px-4 py-3 font-semibold text-white transition hover:bg-primary-dark"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="slide-up">
            <h1 className="text-xl font-bold text-ink">Set some rough budgets</h1>
            <p className="mt-1 text-sm text-muted">
              Ballpark is fine. You can change these anytime in settings, or skip and
              set them later.
            </p>

            <div className="mt-5 space-y-3">
              {BUDGET_FIELDS.map((f) => (
                <div key={f.key} className="flex items-center gap-3">
                  <label className="w-32 text-sm font-medium text-ink">{f.label}</label>
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">
                      $
                    </span>
                    <input
                      inputMode="numeric"
                      value={budgets[f.key] ?? ''}
                      onChange={(e) =>
                        setBudgets((b) => ({ ...b, [f.key]: e.target.value }))
                      }
                      placeholder={f.placeholder}
                      className="w-full rounded-xl border border-border bg-surface py-2.5 pl-7 pr-3 text-ink outline-none focus:border-primary"
                    />
                  </div>
                </div>
              ))}
            </div>

            {error && <p className="mt-4 text-sm text-over-budget">{error}</p>}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 font-semibold text-ink"
              >
                Back
              </button>
              <button
                onClick={finish}
                disabled={saving}
                className="flex-1 rounded-xl bg-primary px-4 py-3 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Start chatting'}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
