import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// The chat is the app, so a signed-in user goes straight there. Everyone else lands
// on the login page. We never show a marketing splash to a returning user.
export default async function Home() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect('/chat');
  redirect('/login');
}
