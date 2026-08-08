'use client';

import { Fragment } from 'react';

// A tiny markdown renderer for the coach's weekly reports. The report format is
// constrained (## headings, - bullets, **bold**, paragraphs) so we can parse it
// safely ourselves rather than pull in a markdown dependency. No raw HTML is ever
// injected, so there is no XSS surface here.
function renderInline(text: string, keyPrefix: string) {
  // Split on **bold** spans and render the odd segments strong.
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={`${keyPrefix}-b-${i}`}>{part}</strong>
    ) : (
      <Fragment key={`${keyPrefix}-t-${i}`}>{part}</Fragment>
    )
  );
}

export default function ReportMarkdown({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];

  function flushBullets() {
    if (bullets.length === 0) return;
    const items = bullets;
    blocks.push(
      <ul key={`ul-${blocks.length}`}>
        {items.map((b, i) => (
          <li key={i}>{renderInline(b, `li-${blocks.length}-${i}`)}</li>
        ))}
      </ul>
    );
    bullets = [];
  }

  lines.forEach((raw) => {
    const line = raw.trimEnd();
    if (line.startsWith('## ')) {
      flushBullets();
      blocks.push(<h2 key={`h-${blocks.length}`}>{line.slice(3)}</h2>);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      bullets.push(line.slice(2));
    } else if (line.trim() === '') {
      flushBullets();
    } else {
      flushBullets();
      blocks.push(<p key={`p-${blocks.length}`}>{renderInline(line, `p-${blocks.length}`)}</p>);
    }
  });
  flushBullets();

  return <div className="markdown text-[15px] text-ink">{blocks}</div>;
}
