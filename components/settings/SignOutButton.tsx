'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function SignOutButton() {
  const router = useRouter();
  const supabase = createClient();

  async function signOut() {
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <button
      onClick={signOut}
      className="w-full rounded-xl border border-border bg-surface py-3 text-sm font-semibold text-over-budget transition hover:bg-over-budget/5"
    >
      Sign out
    </button>
  );
}
