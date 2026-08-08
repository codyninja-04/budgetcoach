import { createClient } from '@supabase/supabase-js';

// Service role client for trusted server contexts only (the weekly report cron).
// It bypasses RLS, so it must never be imported into anything that runs in the
// browser. We always scope its queries by user_id by hand.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
}
