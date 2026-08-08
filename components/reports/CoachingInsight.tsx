'use client';

// Small insight chip shown under a weekly report. We colour it by a light heuristic
// on the wording so a "spike" or "over" reads as a caution while anything else
// reads as neutral/positive. Purely cosmetic, no data depends on it.
export default function CoachingInsight({ text }: { text: string }) {
  const lower = text.toLowerCase();
  const caution = /(spike|over|high|watch|blow|too much|exceed)/.test(lower);
  const good = /(track|good|nice|saved|down|under|win)/.test(lower);

  const tone = caution
    ? 'bg-warning/10 text-warning'
    : good
    ? 'bg-on-track/10 text-on-track'
    : 'bg-background text-ink';

  const icon = caution ? '⚠️' : good ? '✅' : '💡';

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>
      <span>{icon}</span>
      {text}
    </span>
  );
}
