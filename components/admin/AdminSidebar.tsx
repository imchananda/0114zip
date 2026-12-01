'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { ComponentType } from 'react';
import {
  LayoutDashboard,
  UserCircle,
  Calendar,
  FileText,
  Sparkles,
  Trophy,
  BookOpen,
  Film,
  BarChart3,
  Tag,
  Target,
  Gift,
  Bell,
  Image as ImageIcon,
  Activity,
  Palette,
  PanelBottom,
  Theater,
  LayoutGrid,
  Users,
  Settings,
  Zap,
  Globe,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { clearGlobalCacheAction } from '@/app/admin/actions';

type NavItem = {
  href: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  superOnly?: boolean;
  matchPrefix?: boolean;
};
type NavGroup = { label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    label: '1. ภาพรวม',
    items: [
      { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    label: '2. ศิลปิน & สถิติ',
    items: [
      { href: '/admin/profile', icon: UserCircle, label: 'Profiles (2+1)' },
      { href: '/admin/social-stats', icon: BarChart3, label: 'Social & Stats', matchPrefix: true },
    ],
  },
  {
    label: '3. คลังผลงาน & ตารางงาน',
    items: [
      { href: '/admin/content', icon: FileText, label: 'Works & Series' },
      { href: '/admin/brands', icon: Tag, label: 'Brands & CF' },
      { href: '/admin/fashion', icon: Sparkles, label: 'Fashions' },
      { href: '/admin/awards', icon: Trophy, label: 'Awards' },
      { href: '/admin/timeline', icon: BookOpen, label: 'Timeline' },
      { href: '/admin/schedule', icon: Calendar, label: 'Schedule' },
      { href: '/admin/media', icon: Film, label: 'Media & Tags' },
    ],
  },
  {
    label: '4. คอมมูนิตี้',
    items: [
      { href: '/admin/challenges', icon: Target, label: 'Challenges' },
      { href: '/admin/prizes', icon: Gift, label: 'Prizes' },
      { href: '/admin/notifications', icon: Bell, label: 'Alerts' },
    ],
  },
  {
    label: '5. ตกแต่งหน้าเว็บ',
    items: [
      { href: '/admin/homepage-builder', icon: LayoutGrid, label: 'Page Builder', superOnly: true },
      { href: '/admin/hero-slides', icon: ImageIcon, label: 'Hero Banner' },
      { href: '/admin/live-dashboard', icon: Activity, label: 'Live Dashboard', superOnly: true },
      { href: '/admin/banners', icon: Palette, label: 'Banners', superOnly: true },
      { href: '/admin/footer', icon: PanelBottom, label: 'Footer', superOnly: true },
      { href: '/admin/floating-artist-selector', icon: Theater, label: 'Floating Artist', superOnly: true },
    ],
  },
  {
    label: '6. ระบบ & ความปลอดภัย',
    items: [
      { href: '/admin/users', icon: Users, label: 'Users', superOnly: true },
      { href: '/admin/settings', icon: Settings, label: 'Settings', superOnly: true },
      { href: '/admin/monitor', icon: Activity, label: 'System Monitor', superOnly: true },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const { isSuperAdmin } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleClearCache = () => {
    startTransition(async () => {
      const result = await clearGlobalCacheAction();
      if (result.success) {
        setToast({ type: 'success', message: 'ล้างแคชสำเร็จ! หน้าเว็บแสดงข้อมูลล่าสุดแล้ว' });
      } else {
        setToast({ type: 'error', message: `ไม่สามารถล้างแคชได้: ${result.error}` });
      }
      setTimeout(() => setToast(null), 4000);
    });
  };

  const filteredGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.superOnly || isSuperAdmin),
  })).filter((group) => group.items.length > 0);

  const allItems = filteredGroups.flatMap((g) => g.items);

  return (
    <>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-surface border border-theme shadow-2xl text-xs font-medium text-primary animate-fade-in"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-namtan-primary shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 h-screen sticky top-0 bg-surface border-r border-theme/60 transition-all duration-500 ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between px-5 py-7 border-b border-theme/30">
          {!collapsed && (
            <Link href="/admin/dashboard" className="font-display text-xl font-light tracking-tight truncate group">
              <span className="nf-gradient-text font-bold">NTF</span>
              <span className="text-muted/60 ml-2 text-xs font-bold uppercase tracking-widest">Admin</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-xl bg-panel/40 hover:bg-panel text-muted hover:text-primary transition-all duration-300 shadow-sm shrink-0 border border-theme/40"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation links */}
        <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto py-6 px-3 space-y-6 scrollbar-hide">
          {filteredGroups.map((group, idx) => (
            <div key={group.label} className={`space-y-2 ${idx > 0 ? 'pt-4 border-t border-theme/30' : ''}`}>
              {!collapsed && (
                <p className="px-3.5 text-[10px] font-bold uppercase tracking-[0.2em] text-muted opacity-75">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = item.matchPrefix
                    ? pathname.startsWith(item.href)
                    : pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={item.label}
                      className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold tracking-wide transition-all duration-300 border ${
                        isActive
                          ? 'bg-deep-dark text-white border-deep-dark shadow-lg'
                          : 'text-muted border-transparent hover:bg-panel/60 hover:text-primary'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-namtan-primary' : 'opacity-70'}`} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-5 border-t border-theme/40 bg-panel/10 space-y-1.5">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={handleClearCache}
              disabled={isPending}
              className="w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-[11px] font-bold uppercase tracking-[0.15em] text-muted hover:bg-namtan-primary hover:text-deep-dark transition-all duration-300 border border-transparent disabled:opacity-50"
            >
              <Zap className={`w-4 h-4 shrink-0 ${isPending ? 'animate-spin' : ''}`} />
              {!collapsed && <span>{isPending ? 'Clearing...' : 'Clear Cache'}</span>}
            </button>
          )}

          <Link
            href="/"
            className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-[11px] font-bold uppercase tracking-[0.15em] text-muted hover:bg-accent hover:text-deep-dark transition-all duration-300 border border-transparent hover:border-accent"
          >
            <Globe className="w-4 h-4 shrink-0 opacity-70" />
            {!collapsed && <span>Web Portal</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar */}
      <nav aria-label="Admin mobile navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-2xl border-t border-theme safe-area-bottom shadow-2xl">
        <div className="flex overflow-x-auto no-scrollbar py-1">
          {allItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 min-w-[70px] px-2 py-2.5 text-center transition-all shrink-0 ${
                  isActive ? 'text-accent' : 'text-muted opacity-70'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[9px] font-bold uppercase tracking-wider truncate w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
