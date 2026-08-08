'use client';

import { usePathname } from 'next/navigation';
import { formatSGD } from '@/lib/finance';

const TITLES: Record<string, string> = {
  '/chat': 'BudgetCoach',
  '/dashboard': 'Dashboard',
  '/reports': 'Weekly reports',
  '/goals': 'Savings goals',
  '/settings': 'Settings',
  '/history': 'History',
};

function titleFor(pathname: string): string {
  const key = Object.keys(TITLES).find(
    (k) => pathname === k || pathname.startsWith(k + '/')
  );
  return key ? TITLES[key] : 'BudgetCoach';
}

// The header carries the running month total everywhere, so the number the user
// most cares about is always one glance away no matter which tab they are on.
export default function Header({ monthTotal }: { monthTotal: number }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
        <span className="text-base font-bold text-ink">{titleFor(pathname)}</span>
        <span className="rounded-full bg-background px-3 py-1 text-sm font-bold tabular text-primary">
          This month {formatSGD(monthTotal, false)}
        </span>
      </div>
    </header>
  );
}
