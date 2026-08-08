import { createClient } from '@/lib/supabase/server';
import { SavingsGoal } from '@/lib/types';
import GoalsManager from '@/components/goals/GoalsManager';

export const dynamic = 'force-dynamic';

export default async function GoalsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', user!.id)
    .order('is_achieved', { ascending: true })
    .order('created_at', { ascending: false });

  return <GoalsManager initialGoals={(data ?? []) as SavingsGoal[]} />;
}
