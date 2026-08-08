import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { buildAndStoreWeeklyReport } from '@/lib/reports';

export const runtime = 'nodejs';
export const maxDuration = 60;

// POST /api/report/generate -> generate this week's coaching report on demand.
// Used by the "generate report" button on the reports page.
export async function POST() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const report = await buildAndStoreWeeklyReport(supabase, user.id);

  if (!report) {
    return NextResponse.json(
      { error: 'No expenses logged this week yet, so there is nothing to report on.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ report });
}
