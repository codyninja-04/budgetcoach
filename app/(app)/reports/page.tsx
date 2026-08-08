import { createClient } from '@/lib/supabase/server';
import { WeeklyReport } from '@/lib/types';
import WeeklyReportCard from '@/components/reports/WeeklyReportCard';
import GenerateReportButton from '@/components/reports/GenerateReportButton';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('weekly_reports')
    .select('*')
    .eq('user_id', user!.id)
    .order('week_start', { ascending: false });

  const reports = (data ?? []) as WeeklyReport[];

  return (
    <div className="space-y-4 px-4 py-4">
      <GenerateReportButton />

      <div className="space-y-3">
        {reports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
            No reports yet. Log a few expenses this week, then generate your first
            coaching report above.
          </div>
        ) : (
          reports.map((r) => <WeeklyReportCard key={r.id} report={r} />)
        )}
      </div>
    </div>
  );
}
