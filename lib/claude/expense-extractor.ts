import { ExpenseCategory, ExtractedExpense, ALL_CATEGORIES } from '@/lib/types';

// Matches a single [EXPENSE_EXTRACTED] ... [/EXPENSE_EXTRACTED] block. The `g`
// flag lets us pull out several blocks when the user logged more than one thing in
// one message. We tolerate extra whitespace so small formatting drifts from the
// model do not drop a valid expense on the floor.
const BLOCK_RE =
  /\[EXPENSE_EXTRACTED\]\s*amount:\s*([\d.]+)\s*description:\s*(.+?)\s*category:\s*(\w+)\s*confidence:\s*(\w+)\s*\[\/EXPENSE_EXTRACTED\]/gis;

function isValidCategory(value: string): value is ExpenseCategory {
  return (ALL_CATEGORIES as string[]).includes(value);
}

function normaliseConfidence(value: string): 'high' | 'medium' | 'low' {
  const v = value.toLowerCase();
  if (v === 'high' || v === 'medium' || v === 'low') return v;
  return 'medium';
}

// Pulls every expense block out of a completed Claude response. Returns an empty
// array when the message was purely conversational.
export function parseExtractedExpenses(claudeResponse: string): ExtractedExpense[] {
  const results: ExtractedExpense[] = [];
  const matches = claudeResponse.matchAll(BLOCK_RE);

  for (const match of matches) {
    const amount = parseFloat(match[1]);
    const description = match[2].trim();
    const rawCategory = match[3].trim().toLowerCase();

    if (!Number.isFinite(amount) || amount <= 0) continue;
    if (!description) continue;

    results.push({
      amount,
      description,
      category: isValidCategory(rawCategory) ? rawCategory : 'other',
      confidence: normaliseConfidence(match[4].trim()),
    });
  }

  return results;
}

// Backwards compatible single-expense helper kept for callers that only expect one.
export function parseExtractedExpense(claudeResponse: string): ExtractedExpense | null {
  const all = parseExtractedExpenses(claudeResponse);
  return all.length > 0 ? all[0] : null;
}

// Strips the machine-readable blocks out so the chat bubble only shows the natural
// language the coach wrote, never the raw tags.
export function stripExpenseBlocks(claudeResponse: string): string {
  return claudeResponse.replace(BLOCK_RE, '').replace(/\n{3,}/g, '\n\n').trim();
}
