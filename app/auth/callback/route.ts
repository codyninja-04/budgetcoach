import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// OAuth and magic-link callbacks land here. We exchange the code for a session and
// then send the user into the app; the (app) layout decides onboarding vs chat.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/chat';

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
