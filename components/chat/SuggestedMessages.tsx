'use client';

// Shown only on an empty chat to get people over the blank-page problem. A mix of
// logging examples and the kind of finance questions the coach can actually answer.
const SUGGESTIONS = [
  'Spent $12 on GrabFood dinner',
  'How am I doing this month?',
  'Bought a $45 shirt on Shopee',
  'Should I top up my SRS this year?',
  'Kopi and kaya toast, $4.20',
];

export default function SuggestedMessages({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="px-4 py-6">
      <div className="mx-auto max-w-sm rounded-2xl border border-border bg-surface p-5 text-center shadow-sm">
        <div className="mb-2 text-3xl">💬</div>
        <p className="text-[15px] font-semibold text-ink">
          Just tell me what you spent. I&apos;ll handle the rest.
        </p>
        <p className="mt-1 text-sm text-muted">
          Or ask me anything about your money.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-muted transition hover:border-primary hover:text-primary"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
