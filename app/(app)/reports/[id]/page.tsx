import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { WeeklyReport } from '@/lib/types';
import { formatSGD } from '@/lib/finance';
import ReportMarkdown from '@/components/reports/ReportMarkdown';
import CoachingInsight from '@/components/reports/CoachingInsight';

export const dynamic = 'force-dynamic';

export default async function ReportDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('weekly_reports')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user!.id)
    .maybeSingle();

  if (!data) notFound();
  const report = data as WeeklyReport;

  function fmt(d: string) {
    return new Date(d).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  return (
    <div className="px-4 py-4">
      <Link href="/reports" className="text-sm font-semibold text-primary">
        ← All reports
      </Link>

      <div className="mt-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex items-baseline justify-between border-b border-border pb-3">
          <div>
            <h1 className="text-lg font-bold text-ink">Weekly report</h1>
            <p className="text-sm text-muted">
              {fmt(report.week_start)} – {fmt(report.week_end)}
            </p>
          </div>
          <span className="tabular text-xl font-bold text-primary">
            {formatSGD(Number(report.total_spent), false)}
          </span>
        </div>

        <div className="pt-4">
          <ReportMarkdown markdown={report.report_markdown} />
        </div>

        {report.coaching_insights?.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            {report.coaching_insights.map((insight, i) => (
              <CoachingInsight key={i} text={insight} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
