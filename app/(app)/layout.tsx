import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { startOfMonth, toDateString } from '@/lib/finance';
import Header from '@/components/layout/Header';
import BottomNav from '@/components/layout/BottomNav';

// Every authenticated page shares this shell. It enforces sign-in, bounces users
// who have not finished onboarding, and computes the running month total once so
// the header can show it on every tab.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('onboarding_complete')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!profile?.onboarding_complete) redirect('/onboarding');

  const monthStart = toDateString(startOfMonth());
  const { data: expenses } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', user.id)
    .gte('expense_date', monthStart);

  const monthTotal = (expenses ?? []).reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-background">
      <Header monthTotal={monthTotal} />
      <main className="flex flex-1 flex-col">{children}</main>
      <BottomNav />
    </div>
  );
}
