'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, TrendingUp, Camera } from 'lucide-react';

const TABS = [
  { href: '/admin/social-stats', label: 'Live Stats', icon: BarChart3 },
  { href: '/admin/social-stats/snapshots', label: 'Follower History', icon: TrendingUp },
  { href: '/admin/social-stats/ig-posts', label: 'IG Posts & EMV', icon: Camera },
];

export function SocialStatsTabs() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-center gap-2 p-1.5 bg-panel border border-theme/40 rounded-2xl w-fit mb-6">
      {TABS.map((tab) => {
        const isActive = pathname === tab.href;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300 ${
              isActive
                ? 'bg-deep-dark text-white shadow-md'
                : 'text-muted hover:text-primary hover:bg-surface/60'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-namtan-primary' : ''}`} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
