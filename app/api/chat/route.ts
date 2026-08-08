import { createClient } from '@/lib/supabase/server';
import {
  buildBudgetCoachSystemPrompt,
  streamBudgetCoach,
  CoachProfile,
} from '@/lib/claude/budget-coach';
import { computeMonthStats, startOfMonth, toDateString } from '@/lib/finance';
import { ChatMessage, Expense } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

// POST /api/chat
// Streams the coach's reply as plain text. The client renders it live, then parses
// any [EXPENSE_EXTRACTED] blocks itself to show confirmation cards. Expenses are
// only written to the database once the user confirms, via /api/expenses.
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response('unauthorized', { status: 401 });

  const body = (await request.json()) as { messages: ChatMessage[] };
  const incoming = Array.isArray(body.messages) ? body.messages : [];
  if (incoming.length === 0) return new Response('no messages', { status: 400 });

  // Pull the profile and this month's expenses so the coach talks in real numbers.
  const [{ data: profile }, { data: monthExpenses }] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('expenses')
      .select('*')
      .eq('user_id', user.id)
      .gte('expense_date', toDateString(startOfMonth())),
  ]);

  const stats = computeMonthStats((monthExpenses ?? []) as Expense[]);

  const coachProfile: CoachProfile = {
    display_name: profile?.display_name ?? 'friend',
    monthly_income: profile?.monthly_income ?? null,
    budget_food: profile?.budget_food ?? null,
    monthly_savings_target: profile?.monthly_savings_target ?? null,
    employment_status: profile?.employment_status ?? null,
    living_situation: profile?.living_situation ?? null,
  };

  const systemPrompt = buildBudgetCoachSystemPrompt(coachProfile, {
    total_spent: stats.total_spent,
    by_category: stats.by_category,
    days_elapsed: stats.days_elapsed,
    days_in_month: stats.days_in_month,
  });

  // Only the last 20 turns go to the model, matching the rolling window we persist.
  const apiMessages = incoming
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content }));

  const llmStream = streamBudgetCoach(systemPrompt, apiMessages);
  const encoder = new TextEncoder();

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = '';
      try {
        for await (const event of llmStream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            full += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } catch (err) {
        console.error('chat stream error', err);
        controller.enqueue(
          encoder.encode('\n\nSorry, I hit a snag there. Mind trying again?')
        );
      }

      // Persist the rolling conversation so context survives a refresh. We store the
      // user turns as received plus the assistant reply we just produced.
      try {
        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: full,
          timestamp: new Date().toISOString(),
        };
        const merged = [...incoming, assistantMsg].slice(-20);

        const { data: existing } = await supabase
          .from('chat_sessions')
          .select('id')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existing?.id) {
          await supabase
            .from('chat_sessions')
            .update({ messages: merged, message_count: merged.length })
            .eq('id', existing.id);
        } else {
          await supabase
            .from('chat_sessions')
            .insert({ user_id: user.id, messages: merged, message_count: merged.length });
        }
      } catch (err) {
        console.error('chat persist error', err);
      }

      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    },
  });
}
