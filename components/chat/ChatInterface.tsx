'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChatMessage, ExtractedExpense } from '@/lib/types';
import { parseExtractedExpenses, stripExpenseBlocks } from '@/lib/claude/expense-extractor';
import MessageBubble from './MessageBubble';
import ExpenseConfirmCard, { CardStatus } from './ExpenseConfirmCard';
import QuickLogButtons from './QuickLogButtons';
import SuggestedMessages from './SuggestedMessages';

// One assistant reply can surface several expenses (e.g. "kopi and a $12 lunch"),
// so each entry tracks its own list of cards and their individual statuses.
interface Entry extends ChatMessage {
  cards?: { expense: ExtractedExpense; status: CardStatus }[];
}

export default function ChatInterface({ initialMessages }: { initialMessages: ChatMessage[] }) {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>(() =>
    hydrateInitial(initialMessages)
  );
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [entries, streaming]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const userEntry: Entry = {
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    // Placeholder assistant entry that fills in as tokens arrive.
    const pendingAssistant: Entry = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    const nextEntries = [...entries, userEntry, pendingAssistant];
    setEntries(nextEntries);
    setInput('');
    setStreaming(true);

    const payload: ChatMessage[] = nextEntries
      .filter((e, i) => i < nextEntries.length - 1) // drop the empty placeholder
      .map((e) => ({ role: e.role, content: e.content, timestamp: e.timestamp }));

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: payload }),
      });

      if (!res.ok || !res.body) throw new Error('chat request failed');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = '';

      // Stream tokens straight into the last (assistant) entry as they land.
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        const display = stripExpenseBlocks(acc);
        setEntries((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { ...copy[copy.length - 1], content: display };
          return copy;
        });
      }

      // Stream finished: pull out any expenses and attach confirm cards.
      const extracted = parseExtractedExpenses(acc);
      setEntries((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          ...copy[copy.length - 1],
          content: stripExpenseBlocks(acc) || 'Got it.',
          cards: extracted.map((expense) => ({ expense, status: 'pending' as CardStatus })),
        };
        return copy;
      });
    } catch {
      setEntries((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          ...copy[copy.length - 1],
          content: 'Sorry, I could not reach the server. Try again in a moment.',
        };
        return copy;
      });
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  }

  async function confirmCard(entryIdx: number, cardIdx: number, edited: ExtractedExpense) {
    setCardStatus(entryIdx, cardIdx, 'saving');
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: edited.amount,
          description: edited.description,
          category: edited.category,
          logged_via: 'chat',
          ai_extracted: true,
          ai_confidence: edited.confidence,
        }),
      });
      if (!res.ok) throw new Error();
      // Reflect the edited values on the confirmed card, then refresh the header
      // total which is rendered by the server layout.
      setEntries((prev) => {
        const copy = [...prev];
        const cards = [...(copy[entryIdx].cards ?? [])];
        cards[cardIdx] = { expense: edited, status: 'confirmed' };
        copy[entryIdx] = { ...copy[entryIdx], cards };
        return copy;
      });
      router.refresh();
    } catch {
      setCardStatus(entryIdx, cardIdx, 'pending');
    }
  }

  function setCardStatus(entryIdx: number, cardIdx: number, status: CardStatus) {
    setEntries((prev) => {
      const copy = [...prev];
      const cards = [...(copy[entryIdx].cards ?? [])];
      if (!cards[cardIdx]) return prev;
      cards[cardIdx] = { ...cards[cardIdx], status };
      copy[entryIdx] = { ...copy[entryIdx], cards };
      return copy;
    });
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  const empty = entries.length === 0;

  return (
    <div className="flex flex-1 flex-col">
      <div ref={scrollRef} className="thin-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {empty ? (
          <SuggestedMessages onPick={(t) => send(t)} />
        ) : (
          entries.map((entry, i) => (
            <div key={i} className="space-y-1">
              <MessageBubble role={entry.role} content={entry.content} />
              {entry.cards?.map((card, ci) => (
                <ExpenseConfirmCard
                  key={ci}
                  expense={card.expense}
                  status={card.status}
                  onConfirm={(edited) => confirmCard(i, ci, edited)}
                  onDismiss={() => setCardStatus(i, ci, 'dismissed')}
                />
              ))}
            </div>
          ))
        )}
      </div>

      <div className="border-t border-border bg-surface">
        <QuickLogButtons
          onPick={(t) => {
            setInput(t);
            inputRef.current?.focus();
          }}
        />
        <div className="flex items-end gap-2 px-4 pb-4 pt-1">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            placeholder="Just tell me what you spent..."
            className="thin-scroll max-h-28 flex-1 resize-none rounded-2xl border border-border bg-white px-4 py-2.5 text-[15px] text-ink outline-none focus:border-primary"
          />
          <button
            onClick={() => send(input)}
            disabled={streaming || !input.trim()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-dark disabled:opacity-50"
            aria-label="Send"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12l16-8-6 8 6 8-16-8z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

// Rebuilds entries from a persisted session. Assistant messages are stored with
// their raw [EXPENSE_EXTRACTED] blocks, so we strip those for display. We do not
// re-surface confirm cards on reload: anything logged was already saved, and
// re-prompting to confirm it would risk a duplicate.
function hydrateInitial(messages: ChatMessage[]): Entry[] {
  return messages.map((m) => ({
    ...m,
    content: m.role === 'assistant' ? stripExpenseBlocks(m.content) || m.content : m.content,
  }));
}
