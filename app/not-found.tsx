import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <div className="text-4xl">🤔</div>
      <h1 className="text-lg font-bold text-ink">Nothing here</h1>
      <p className="text-sm text-muted">That page does not exist.</p>
      <Link href="/chat" className="mt-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white">
        Back to chat
      </Link>
    </main>
  );
}
