import Anthropic from '@anthropic-ai/sdk';
import { Expense } from '@/lib/types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

export interface WeeklyReportResult {
  markdown: string;
  totalThisWeek: number;
  byCategory: Record<string, number>;
  insights: string[];
}

// Generates the weekly coaching write-up. Returns the markdown plus the computed
// totals and a short list of insight chips (parsed from an [INSIGHTS] block) so the
// caller can persist everything the reports UI needs in one shot.
export async function generateWeeklyReport(
  profile: { display_name: string; monthly_income: number | null; budget_food: number | null },
  weekExpenses: Expense[],
  totalThisMonth: number,
  lastWeekTotal: number | null,
  monthBudget: number | null
): Promise<WeeklyReportResult> {
  const totalThisWeek = weekExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const byCategory = weekExpenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
    return acc;
  }, {} as Record<string, number>);

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 700,
    system: `You write weekly personal finance coaching reports for Singapore residents. Be specific, direct, and actionable. Reference actual numbers, not vague trends.

Structure:
## This week in numbers
## What stands out
## One thing to try this week
## Quick wins

Keep it under 250 words. Sound like a friend who has seen your bank statement — honest but supportive. Not preachy. Occasional Singapore reference is fine.

After the report, on a new line, output a short machine-readable block with 2-4 punchy insight chips (max 4 words each):
[INSIGHTS]
Food delivery spike
Transport on track
[/INSIGHTS]`,
    messages: [
      {
        role: 'user',
        content: `User: ${profile.display_name}
Income: ${profile.monthly_income ? `$${profile.monthly_income}/month` : 'not set'}
Food budget: ${profile.budget_food ? `$${profile.budget_food}/month` : 'not set'}

This week: $${totalThisWeek.toFixed(2)} spent across ${weekExpenses.length} transactions
Last week: ${lastWeekTotal ? `$${lastWeekTotal.toFixed(2)}` : 'no data'}
This month so far: $${totalThisMonth.toFixed(2)}${monthBudget ? ` of $${monthBudget} budget` : ''}

Breakdown this week:
${Object.entries(byCategory)
  .sort(([, a], [, b]) => b - a)
  .map(([cat, amt]) => `  ${cat}: $${amt.toFixed(2)}`)
  .join('\n')}

Top transactions:
${weekExpenses
  .sort((a, b) => Number(b.amount) - Number(a.amount))
  .slice(0, 5)
  .map((e) => `  $${Number(e.amount).toFixed(2)} — ${e.description}`)
  .join('\n')}

Write the weekly report.`,
      },
    ],
  });

  const raw = response.content[0].type === 'text' ? response.content[0].text : '';

  const insightsMatch = raw.match(/\[INSIGHTS\]([\s\S]*?)\[\/INSIGHTS\]/i);
  const insights = insightsMatch
    ? insightsMatch[1]
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const markdown = raw.replace(/\[INSIGHTS\][\s\S]*?\[\/INSIGHTS\]/i, '').trim();

  return { markdown, totalThisWeek, byCategory, insights };
}
