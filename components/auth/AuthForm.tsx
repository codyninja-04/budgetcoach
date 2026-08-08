'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

// Shared sign-in / sign-up form. Supabase treats magic-link email OTP the same for
// new and returning users, so both pages render this and just tweak the copy. We
// also offer Google OAuth as the one-tap path most people will use.
export default function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined;

  async function signInWithGoogle() {
    setError(null);
    // Created lazily inside the handler so the Supabase env vars are only needed in
    // the browser, never during the static prerender of this page.
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) setError(error.message);
  }

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-8 shadow-sm">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-2xl">
          💬
        </div>
        <h1 className="text-xl font-bold text-ink">
          {mode === 'login' ? 'Welcome back' : 'Start with BudgetCoach'}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Your money buddy that works like a chat.
        </p>
      </div>

      {sent ? (
        <div className="rounded-xl bg-background p-4 text-center text-sm text-ink">
          Check your inbox. We sent a magic link to <strong>{email}</strong>. Tap it
          on this device to sign in.
        </div>
      ) : (
        <>
          <button
            onClick={signInWithGoogle}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-ink transition hover:bg-background"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-4 flex items-center gap-3 text-xs text-muted">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={sendMagicLink} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-ink outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Email me a magic link'}
            </button>
          </form>
        </>
      )}

      {error && <p className="mt-4 text-center text-sm text-over-budget">{error}</p>}

      <p className="mt-6 text-center text-xs text-muted">
        {mode === 'login' ? (
          <>
            New here?{' '}
            <a href="/signup" className="font-semibold text-primary">
              Create an account
            </a>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <a href="/login" className="font-semibold text-primary">
              Sign in
            </a>
          </>
        )}
      </p>
    </div>
  );
}
