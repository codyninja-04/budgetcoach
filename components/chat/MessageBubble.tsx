'use client';

// A single chat bubble. User messages sit right in WhatsApp green, the coach sits
// left on a white surface. We keep it presentational so the parent owns all state.
export default function MessageBubble({
  role,
  content,
}: {
  role: 'user' | 'assistant';
  content: string;
}) {
  const isUser = role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed shadow-sm ${
          isUser
            ? 'rounded-br-md bg-chat-user text-ink'
            : 'rounded-bl-md border border-border bg-chat-bot text-ink'
        }`}
      >
        {content || (
          <span className="inline-flex gap-1 py-1">
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
          </span>
        )}
      </div>
    </div>
  );
}
