import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import OnboardingFlow from '@/components/onboarding/OnboardingFlow';

// Onboarding lives outside the (app) group so the app layout's "not onboarded"
// redirect does not loop back onto itself. A finished user is sent to the chat.
export default async function OnboardingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('onboarding_complete, display_name')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profile?.onboarding_complete) redirect('/chat');

  const defaultName =
    profile?.display_name ||
    (user.user_metadata?.full_name as string) ||
    user.email?.split('@')[0] ||
    '';

  return <OnboardingFlow defaultName={defaultName} />;
}
