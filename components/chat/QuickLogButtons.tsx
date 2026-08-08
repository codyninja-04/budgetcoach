'use client';

// High-frequency shortcuts that sit right above the input. Tapping one drops a
// ready-made sentence into the chat box so the $1.80 kopi or the EZ-link tap is a
// single tap plus send. These are the small, repeated buys people never bother to
// log in other apps.
const SHORTCUTS = [
  { emoji: '☕', label: 'Kopi $1.80', text: 'Kopi $1.80' },
  { emoji: '🚇', label: 'MRT', text: 'MRT ride $1.60' },
  { emoji: '🍜', label: 'Hawker', text: 'Hawker lunch $5' },
  { emoji: '🛒', label: 'Grocery', text: 'Groceries $' },
  { emoji: '📦', label: 'Delivery', text: 'GrabFood order $' },
];

export default function QuickLogButtons({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="thin-scroll flex gap-2 overflow-x-auto px-4 pb-2 pt-1">
      {SHORTCUTS.map((s) => (
        <button
          key={s.label}
          onClick={() => onPick(s.text)}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-ink shadow-sm transition hover:border-primary hover:text-primary"
        >
          <span>{s.emoji}</span>
          {s.label}
        </button>
      ))}
    </div>
  );
}
