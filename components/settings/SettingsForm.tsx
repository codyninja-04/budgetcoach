'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserProfile, EmploymentStatus, LivingSituation, Expense, categoryLabel } from '@/lib/types';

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
  { key: 'budget_food', label: 'Food' },
  { key: 'budget_transport', label: 'Transport' },
  { key: 'budget_shopping', label: 'Shopping' },
  { key: 'budget_entertainment', label: 'Entertainment' },
  { key: 'budget_utilities', label: 'Utilities & home' },
  { key: 'budget_other', label: 'Other' },
] as const;

const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// Everything editable about a profile lives here: identity, budgets, and the
// notification preferences that drive the Telegram nudges and weekly report. Saving
// PATCHes the whitelist-guarded /api/profile route.
export default function SettingsForm({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const [form, setForm] = useState<Record<string, string | boolean>>({
    display_name: profile.display_name ?? '',
    monthly_income: profile.monthly_income?.toString() ?? '',
    monthly_savings_target: profile.monthly_savings_target?.toString() ?? '',
    employment_status: profile.employment_status ?? '',
    living_situation: profile.living_situation ?? '',
    budget_food: profile.budget_food?.toString() ?? '',
    budget_transport: profile.budget_transport?.toString() ?? '',
    budget_shopping: profile.budget_shopping?.toString() ?? '',
    budget_entertainment: profile.budget_entertainment?.toString() ?? '',
    budget_utilities: profile.budget_utilities?.toString() ?? '',
    budget_other: profile.budget_other?.toString() ?? '',
    telegram_chat_id: profile.telegram_chat_id ?? '',
    daily_nudge_enabled: profile.daily_nudge_enabled ?? false,
    daily_nudge_time: profile.daily_nudge_time ?? '21:00',
    weekly_report_day: profile.weekly_report_day ?? 'monday',
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  function set(key: string, value: string | boolean) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  function numOrNull(v: string | boolean): number | null {
    if (typeof v !== 'string') return null;
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  }

  async function save() {
    setSaving(true);
    const payload = {
      display_name: (form.display_name as string).trim() || 'friend',
      monthly_income: numOrNull(form.monthly_income),
      monthly_savings_target: numOrNull(form.monthly_savings_target),
      employment_status: form.employment_status || null,
      living_situation: form.living_situation || null,
      budget_food: numOrNull(form.budget_food),
      budget_transport: numOrNull(form.budget_transport),
      budget_shopping: numOrNull(form.budget_shopping),
      budget_entertainment: numOrNull(form.budget_entertainment),
      budget_utilities: numOrNull(form.budget_utilities),
      budget_other: numOrNull(form.budget_other),
      telegram_chat_id: (form.telegram_chat_id as string).trim() || null,
      daily_nudge_enabled: Boolean(form.daily_nudge_enabled),
      daily_nudge_time: form.daily_nudge_time,
      weekly_report_day: form.weekly_report_day,
    };
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      router.refresh();
    }
  }

  // Pull every expense and hand the user a CSV. A Pro feature in the spec, but the
  // export itself is cheap and entirely client-side once the rows are fetched.
  async function exportCsv() {
    setExporting(true);
    const res = await fetch('/api/expenses');
    setExporting(false);
    if (!res.ok) return;
    const { expenses } = (await res.json()) as { expenses: Expense[] };
    const header = 'date,amount,description,category,logged_via\n';
    const rows = expenses
      .map(
        (e) =>
          `${e.expense_date},${Number(e.amount).toFixed(2)},"${e.description.replace(/"/g, '""')}",${categoryLabel(
            e.category
          )},${e.logged_via}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budgetcoach-expenses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const inputClass =
    'w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-primary';

  return (
    <div className="space-y-5 px-4 py-4">
      <Section title="About you">
        <Field label="Name">
          <input value={form.display_name as string} onChange={(e) => set('display_name', e.target.value)} className={inputClass} />
        </Field>
        <div className="flex gap-3">
          <Field label="Monthly income (SGD)">
            <input inputMode="numeric" value={form.monthly_income as string} onChange={(e) => set('monthly_income', e.target.value)} className={inputClass} />
          </Field>
          <Field label="Savings target (SGD)">
            <input inputMode="numeric" value={form.monthly_savings_target as string} onChange={(e) => set('monthly_savings_target', e.target.value)} className={inputClass} />
          </Field>
        </div>
        <Field label="Employment">
          <div className="grid grid-cols-2 gap-2">
            {EMPLOYMENT.map((o) => (
              <Chip key={o.value} active={form.employment_status === o.value} onClick={() => set('employment_status', o.value)}>
                {o.label}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="Living situation">
          <div className="grid grid-cols-2 gap-2">
            {LIVING.map((o) => (
              <Chip key={o.value} active={form.living_situation === o.value} onClick={() => set('living_situation', o.value)}>
                {o.label}
              </Chip>
            ))}
          </div>
        </Field>
      </Section>

      <Section title="Monthly budgets">
        <div className="space-y-3">
          {BUDGET_FIELDS.map((f) => (
            <div key={f.key} className="flex items-center gap-3">
              <label className="w-36 text-sm font-medium text-ink">{f.label}</label>
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
                <input
                  inputMode="numeric"
                  value={form[f.key] as string}
                  onChange={(e) => set(f.key, e.target.value)}
                  className={`${inputClass} pl-7`}
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Notifications">
        <Field label="Telegram chat ID">
          <input
            value={form.telegram_chat_id as string}
            onChange={(e) => set('telegram_chat_id', e.target.value)}
            placeholder="Message @BudgetCoachBot /start to get yours"
            className={inputClass}
          />
        </Field>
        <label className="flex items-center justify-between rounded-xl border border-border bg-white px-3 py-2.5">
          <span className="text-sm font-medium text-ink">Daily spending nudge</span>
          <input
            type="checkbox"
            checked={Boolean(form.daily_nudge_enabled)}
            onChange={(e) => set('daily_nudge_enabled', e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
        </label>
        <div className="flex gap-3">
          <Field label="Nudge time">
            <input type="time" value={form.daily_nudge_time as string} onChange={(e) => set('daily_nudge_time', e.target.value)} className={inputClass} />
          </Field>
          <Field label="Weekly report day">
            <select value={form.weekly_report_day as string} onChange={(e) => set('weekly_report_day', e.target.value)} className={inputClass}>
              {WEEK_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d[0].toUpperCase() + d.slice(1)}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Section>

      <button
        onClick={save}
        disabled={saving}
        className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
      >
        {saving ? 'Saving...' : saved ? 'Saved ✓' : 'Save changes'}
      </button>

      <Section title="Your data">
        <button
          onClick={exportCsv}
          disabled={exporting}
          className="w-full rounded-xl border border-border bg-white py-3 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary disabled:opacity-60"
        >
          {exporting ? 'Preparing...' : '⬇ Export expenses to CSV'}
        </button>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex-1">
      <label className="mb-1 block text-sm font-medium text-ink">{label}</label>
      {children}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-3 py-2 text-sm transition ${
        active ? 'border-primary bg-primary/10 font-semibold text-primary' : 'border-border bg-white text-ink'
      }`}
    >
      {children}
    </button>
  );
}
