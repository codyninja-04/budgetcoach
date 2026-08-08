'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Persistent bottom tab bar, the way a chat-first mobile app navigates. Chat sits
// first because logging an expense is the whole point; everything else is review.
const TABS = [
  { href: '/chat', label: 'Chat', icon: '💬' },
  { href: '/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/reports', label: 'Reports', icon: '🗒️' },
  { href: '/goals', label: 'Goals', icon: '🎯' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-20 border-t border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-lg items-stretch justify-between px-2">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(tab.href + '/');
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition ${
                active ? 'text-primary' : 'text-muted'
              }`}
            >
              <span className={`text-lg ${active ? 'scale-110' : ''} transition-transform`}>
                {tab.icon}
              </span>
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
