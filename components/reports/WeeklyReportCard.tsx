'use client';

import Link from 'next/link';
import { WeeklyReport } from '@/lib/types';
import { formatSGD } from '@/lib/finance';

// List-item summary of one weekly report. Links through to the full read. Shows the
// week range and the headline number so the list scans quickly.
export default function WeeklyReportCard({ report }: { report: WeeklyReport }) {
  function fmt(d: string) {
    return new Date(d).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
  }

  return (
    <Link
      href={`/reports/${report.id}`}
      className="block rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:border-primary"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-ink">
          {fmt(report.week_start)} – {fmt(report.week_end)}
        </span>
        <span className="tabular text-sm font-bold text-primary">
          {formatSGD(Number(report.total_spent), false)}
        </span>
      </div>
      {report.coaching_insights?.length > 0 && (
        <p className="mt-1 truncate text-xs text-muted">
          {report.coaching_insights.slice(0, 3).join(' · ')}
        </p>
      )}
    </Link>
  );
}
