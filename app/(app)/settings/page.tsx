import { createClient } from '@/lib/supabase/server';
import { UserProfile } from '@/lib/types';
import SettingsForm from '@/components/settings/SettingsForm';
import SignOutButton from '@/components/settings/SignOutButton';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', user!.id)
    .maybeSingle();

  const profile = (data ?? { user_id: user!.id }) as UserProfile;

  return (
    <div className="pb-6">
      <SettingsForm profile={profile} />
      <div className="px-4">
        <p className="mb-3 text-center text-xs text-muted">
          Signed in as {user?.email}
        </p>
        <SignOutButton />
      </div>
    </div>
  );
}
