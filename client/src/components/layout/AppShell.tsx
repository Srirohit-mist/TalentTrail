import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard, Dna, Compass, Map, Route, Bot, FileText, Lightbulb,
  Mic, Briefcase, BarChart3, TrendingUp, Shield, UserCircle, Sun, Moon,
  Sparkles, LogOut, Menu, X, Bell, Search, Scale, IndianRupee, Orbit,
  Target, Users, Cpu
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { NotificationItem } from '@/types';
import { FloatingAIMentor } from '@/components/effects/FloatingAIMentor';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Daily Missions & Badges', to: '/missions', icon: Target },
      { label: 'Analytics Center (20 Charts)', to: '/analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Career Intelligence',
    items: [
      { label: '3D Career Galaxy', to: '/galaxy', icon: Orbit },
      { label: 'AI Career Twin', to: '/career-twin', icon: Cpu },
      { label: 'Career DNA Analysis', to: '/career-dna', icon: Dna },
      { label: 'Career Recommendations', to: '/careers', icon: Compass },
      { label: 'Compare Roles', to: '/compare', icon: Scale },
      { label: 'Skill Gap Analysis', to: '/skill-gap', icon: Map },
      { label: 'Career Roadmaps (10)', to: '/roadmaps', icon: Route },
      { label: 'India Industry Insights', to: '/insights', icon: TrendingUp },
    ],
  },
  {
    title: 'AI & Preparation',
    items: [
      { label: 'AI Mentor Assistant', to: '/assistant', icon: Bot },
      { label: 'Resume Lab & ATS', to: '/resume-lab', icon: FileText },
      { label: 'Project Recommender', to: '/projects', icon: Lightbulb },
      { label: 'Interview Prep Center', to: '/interviews', icon: Mic },
      { label: 'Salary Explorer & Offer Lab', to: '/tools', icon: IndianRupee },
    ],
  },
  {
    title: 'Ecosystem & Community',
    items: [
      { label: 'Opportunity Hub & Courses', to: '/opportunities', icon: Briefcase },
      { label: 'Community Showcase', to: '/community', icon: Users },
    ],
  },
  {
    title: 'Account & Governance',
    items: [
      { label: 'Student Profile', to: '/profile', icon: UserCircle },
      { label: 'Admin Console', to: '/admin', icon: Shield, adminOnly: true },
    ],
  },
];

const pillBtn =
  'inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#1B1433] bg-white px-3.5 py-2 text-xs font-bold text-[#1B1433] shadow-[3px_3px_0_#1B1433] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#FFCB3D] hover:shadow-[4px_4px_0_#1B1433] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#1B1433] cursor-pointer';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, theme, toggleTheme } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifData } = useQuery({
    queryKey: ['notifications', user?._id],
    queryFn: async () => (await api.get('/user/notifications')).data as { notifications: NotificationItem[] },
    enabled: Boolean(user),
  });

  const notifications = notifData?.notifications || [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async (n: NotificationItem) => {
    await api.patch(`/user/notifications/${n._id}/read`);
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5 overflow-y-auto pr-1">
        <Link to="/" className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-10 w-10 -rotate-3 items-center justify-center rounded-[12px] border-[2.5px] border-[#1B1433] bg-[#FFCB3D] shadow-[3px_3px_0_#1B1433]">
            <Sparkles className="h-5 w-5 text-[#1B1433]" />
          </div>
          <div className="leading-none">
            <span className="font-display text-[21px] font-extrabold tracking-[-0.04em] text-[#1B1433]">TalentTrail</span>
            <span className="mt-1 block font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#4B2BD6]">
              India Intelligence
            </span>
          </div>
        </Link>

        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => !i.adminOnly || user?.role === 'admin');
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title} className="space-y-1">
              <div className="px-3 pb-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#6E6787]">
                {group.title}
              </div>
              {visibleItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-2.5 rounded-full px-3 py-2 text-[13px] font-semibold transition-all duration-150',
                      isActive
                        ? 'border-2 border-[#1B1433] bg-[#6C47FF] text-white shadow-[3px_3px_0_#1B1433]'
                        : 'border-2 border-transparent text-[#4A4363] hover:border-[#1B1433] hover:bg-[#FFCB3D] hover:text-[#1B1433]'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon className={cn('h-4 w-4 shrink-0', isActive && 'text-[#FFCB3D]')} />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          );
        })}
      </div>

      <div className="mt-4 space-y-2 border-t-[2.5px] border-dashed border-[#1B1433]/25 pt-3">
        {user ? (
          <button
            type="button"
            onClick={() => {
              logout();
              queryClient.clear();
              navigate('/auth');
            }}
            className="flex w-full items-center gap-2 rounded-full border-2 border-transparent px-3 py-2 text-[13px] font-semibold text-[#4A4363] transition hover:border-[#1B1433] hover:bg-[#FF4D5E] hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        ) : (
          <Link
            to="/auth"
            className="flex w-full items-center justify-center rounded-full border-2 border-[#1B1433] bg-[#6C47FF] px-3 py-2 text-xs font-bold text-white shadow-[3px_3px_0_#1B1433]"
          >
            Sign In / Register
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r-[2.5px] border-[#1B1433] bg-[#FFFBF4] lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#1B1433]/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-68 max-w-[82vw] border-r-[2.5px] border-[#1B1433] bg-[#FFFBF4] shadow-[8px_0_0_#1B1433]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-full border-2 border-[#1B1433] bg-[#FFCB3D] p-1.5 text-[#1B1433]"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-[2.5px] border-[#1B1433] bg-[#FFF4E4]/95 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-full border-2 border-[#1B1433] bg-white p-2 text-[#1B1433] shadow-[2px_2px_0_#1B1433] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#4A4363] sm:flex">
              <span className="h-2.5 w-2.5 animate-pulse-glow rounded-full border-2 border-[#1B1433] bg-[#5BE3B0]" />
              <span>India Market Telemetry • {user?.city ? `${user.city}${user?.state ? `, ${user.state}` : ''}` : 'Location not set'}</span>
            </div>
          </div>

          <div className="relative flex items-center gap-2 sm:gap-2.5">
            <button
              onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
              className={cn(pillBtn, 'hidden sm:inline-flex')}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Quick Jump</span>
              <kbd className="rounded-md border-2 border-[#1B1433] bg-[#FFF4E4] px-1.5 py-0.5 font-mono text-[10px] font-bold">Ctrl K</kbd>
            </button>

            {user && (
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  aria-label="Notifications"
                  className={cn(pillBtn, 'relative px-2.5')}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#1B1433] bg-[#FF5EA8] font-mono text-[9px] font-bold text-[#1B1433]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 z-50 mt-3 w-80 space-y-2 rounded-[22px] border-[2.5px] border-[#1B1433] bg-[#FFFBF4] p-3 shadow-[6px_6px_0_#1B1433]">
                    <div className="flex items-center justify-between px-1">
                      <span className="eyebrow">Notifications</span>
                      <span className="font-mono text-[10px] font-bold text-[#6E6787]">{unreadCount} unread</span>
                    </div>
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="py-4 text-center text-xs font-medium text-[#6E6787]">No notifications yet.</div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            onClick={() => markRead(n)}
                            className={`w-full rounded-[14px] p-2.5 text-left text-xs transition cursor-pointer ${
                              n.read
                                ? 'border-2 border-[#1B1433]/15 bg-[#FFF4E4] text-[#4A4363]'
                                : 'border-2 border-[#1B1433] bg-[#FFCB3D] text-[#1B1433] shadow-[2px_2px_0_#1B1433]'
                            }`}
                          >
                            <div className="font-bold">{n.title}</div>
                            <div className="mt-0.5 text-[11px] opacity-80">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button onClick={toggleTheme} aria-label="Toggle color theme" className={cn(pillBtn, 'px-2.5')}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user && (
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full border-2 border-[#1B1433] bg-white py-1.5 pl-1.5 pr-3 shadow-[3px_3px_0_#1B1433] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#C6F35A] hover:shadow-[4px_4px_0_#1B1433]"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1B1433] bg-[#FF5EA8] font-display text-xs font-extrabold text-[#1B1433]">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden max-w-[110px] truncate text-xs font-bold sm:inline">{user.name}</span>
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <FloatingAIMentor />
      </div>
    </div>
  );
};
