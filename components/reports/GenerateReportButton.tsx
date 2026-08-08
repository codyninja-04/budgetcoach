'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// Triggers on-demand generation of this week's report. The cron does this weekly
// too, but people like to pull it up whenever, so we expose a button. On success we
// route straight into the freshly written report.
export default function GenerateReportButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setBusy(true);
    setError(null);
    const res = await fetch('/api/report/generate', { method: 'POST' });
    setBusy(false);
    if (res.ok) {
      const { report } = await res.json();
      router.push(`/reports/${report.id}`);
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? 'Could not generate a report right now.');
    }
  }

  return (
    <div>
      <button
        onClick={generate}
        disabled={busy}
        className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
      >
        {busy ? 'Writing your report...' : '✨ Generate this week’s report'}
      </button>
      {error && <p className="mt-2 text-center text-sm text-over-budget">{error}</p>}
    </div>
  );
}
