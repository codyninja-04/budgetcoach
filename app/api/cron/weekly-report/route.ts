import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { buildAndStoreWeeklyReport } from '@/lib/reports';
import { sendTelegramMessage } from '@/lib/telegram/send-message';
import { formatSGD } from '@/lib/finance';

export const runtime = 'nodejs';
export const maxDuration = 300;

// GET /api/cron/weekly-report
// Vercel Cron hits this weekly. It generates a report for every user who logged
// something this week and, where a Telegram chat is linked, sends a short nudge
// with a link to the full report. Protected by CRON_SECRET.
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Only bother with users who have a display name (i.e. finished onboarding).
  const { data: profiles, error } = await supabase
    .from('user_profiles')
    .select('user_id, display_name, telegram_chat_id');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
  let generated = 0;
  let sent = 0;

  for (const profile of profiles ?? []) {
    try {
      const report = await buildAndStoreWeeklyReport(supabase, profile.user_id);
      if (!report) continue;
      generated++;

      if (profile.telegram_chat_id) {
        const name = profile.display_name ?? 'there';
        const text = `*Your BudgetCoach weekly report is ready, ${name}* 🗒️\n\nYou spent *${formatSGD(
          Number(report.total_spent)
        )}* this week.\n\nRead the full rundown: ${appUrl}/reports/${report.id}`;
        const ok = await sendTelegramMessage(profile.telegram_chat_id, text);
        if (ok) {
          await supabase
            .from('weekly_reports')
            .update({ was_sent_telegram: true })
            .eq('id', report.id);
          sent++;
        }
      }
    } catch (err) {
      console.error('weekly report failed for', profile.user_id, err);
    }
  }

  return NextResponse.json({ ok: true, generated, sent });
}
