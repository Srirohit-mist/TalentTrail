import React, { useState } from 'react';
import { NavLink, useLocation, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  MapPin,
  FileText,
  Cpu,
  TrendingUp,
  Target,
  Sparkles,
  GitBranch,
  Compass,
  DollarSign,
  Share2,
  BookOpen,
  CheckSquare,
  BarChart3,
  Lightbulb,
  ShieldCheck,
  Bell,
  Sun,
  Moon,
  Search,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useUser } from '../context/UserContext';
import { useAuth } from '../context/AuthContext';
import AIAssistantWidget from '../components/AIAssistantWidget';
import { LogIn, LogOut, UserPlus } from 'lucide-react';

const NAV_SECTIONS = [
  {
    title: 'INTELLIGENCE CORE',
    items: [
      { name: 'Overview Dashboard', path: '/', icon: LayoutDashboard },
      { name: 'Job Market Explorer', path: '/jobs', icon: Briefcase },
      { name: 'Global Opportunity Map', path: '/map', icon: MapPin },
      { name: 'Resume & Skill Parser', path: '/resume', icon: FileText },
    ],
  },
  {
    title: 'AI SKILL & CAREER LAB',
    items: [
      { name: 'AI Co-Pilot & Mock Lab', path: '/copilot', icon: Sparkles },
      { name: 'Skill Intelligence', path: '/skills', icon: Cpu },
      { name: 'Skill Gap & Fit Score', path: '/skill-gap', icon: Target },
      { name: 'Skill Demand Forecast', path: '/forecast', icon: TrendingUp },
      { name: 'Skill Graph Network', path: '/network', icon: Share2 },
      { name: 'Career Recommendations', path: '/recommendations', icon: Compass },
      { name: 'Career Simulator', path: '/simulator', icon: Zap },
      { name: 'Career Comparison', path: '/compare', icon: GitBranch },
      { name: 'Opportunity Radar', path: '/radar', icon: Target },
    ],
  },
  {
    title: 'CAREER OPS & STRATEGY',
    items: [
      { name: 'Salary Intelligence', path: '/salary', icon: DollarSign },
      { name: 'AI Learning Roadmap', path: '/roadmap', icon: BookOpen },
      { name: 'Application Pipeline', path: '/tracker', icon: CheckSquare },
      { name: 'Advanced Analytics', path: '/analytics', icon: BarChart3 },
      { name: 'Personalized Insights', path: '/insights', icon: Lightbulb },
      { name: 'AI Governance & Privacy', path: '/ethics', icon: ShieldCheck },
    ],
  },
];

export default function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { theme, toggleTheme } = useTheme();
  const { userProfile, notifications, setNotifications } = useUser();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = notifications.filter(n => n.unread).length;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/jobs?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
  };

  // Get current page title for breadcrumb
  let currentPageTitle = 'Dashboard';
  NAV_SECTIONS.forEach(sec => {
    const found = sec.items.find(i => i.path === location.pathname);
    if (found) currentPageTitle = found.name;
  });

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#070C18] text-slate-100 font-sans">
      {/* SIDEBAR (Desktop) */}
      <aside
        className={`${
          isSidebarOpen ? 'w-64' : 'w-20'
        } hidden md:flex flex-col border-r border-[#1C2B4D] bg-[#0A1020]/95 backdrop-blur-2xl transition-all duration-300 z-30 select-none shadow-2xl`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-[#1C2B4D]">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 shrink-0 border border-cyan-400/30">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            {isSidebarOpen && (
              <div className="leading-tight">
                <span className="font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300 text-lg">
                  TalentTrail
                </span>
                <span className="block text-[9px] font-bold text-cyan-400 uppercase tracking-widest">
                  Autonomous AI Career
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition"
            title={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {isSidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_SECTIONS.map((sec, idx) => (
            <div key={idx} className="space-y-1">
              {isSidebarOpen && (
                <div className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {sec.title}
                </div>
              )}
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={`flex items-center px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600/30 via-cyan-500/20 to-transparent text-cyan-300 border border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                    }`}
                    title={!isSidebarOpen ? item.name : undefined}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                        isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                      } ${isSidebarOpen ? 'mr-3' : 'mx-auto'}`}
                    />
                    {isSidebarOpen && (
                      <span className="truncate">{item.name}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* User Mini Profile / Auth Section */}
        <div className="p-3 border-t border-[#1C2B4D] bg-[#070D1A]">
          {isAuthenticated && user ? (
            <div className="flex items-center space-x-3 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-md shadow-cyan-500/30 shrink-0 uppercase">
                {user.full_name ? user.full_name.split(' ').map(n => n[0]).join('').slice(0, 2) : user.username?.slice(0, 2) || 'U'}
              </div>
              {isSidebarOpen && (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-200 truncate">{user.full_name || user.username}</p>
                    <button
                      onClick={logout}
                      className="p-1 text-slate-500 hover:text-rose-400 transition"
                      title="Sign Out"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[10px] text-cyan-400 truncate font-medium">{user.target_role || 'Candidate'}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              {isSidebarOpen ? (
                <>
                  <NavLink
                    to="/login"
                    className="w-full py-2 px-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-semibold text-indigo-300 flex items-center justify-center gap-2 transition"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </NavLink>
                  <NavLink
                    to="/register"
                    className="w-full py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] font-medium text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Create Account</span>
                  </NavLink>
                </>
              ) : (
                <NavLink
                  to="/login"
                  className="w-10 h-10 mx-auto rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 flex items-center justify-center transition"
                  title="Sign In"
                >
                  <LogIn className="w-4 h-4" />
                </NavLink>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* MAIN VIEWPORT */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 border-b border-[#1C2B4D] bg-[#0A1020]/80 backdrop-blur-xl px-4 md:px-6 flex items-center justify-between shrink-0 z-20">
          {/* Left: Mobile hamburger & Breadcrumb */}
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="flex items-center space-x-2 text-xs text-slate-400 font-medium">
              <span className="text-slate-500">TalentTrail AI</span>
              <span>/</span>
              <span className="text-cyan-400 font-semibold">{currentPageTitle}</span>
            </div>
          </div>

          {/* Center: Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden sm:flex items-center relative max-w-xs md:max-w-md w-full mx-4"
          >
            <Search className="w-4 h-4 absolute left-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search roles, companies, or technologies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-12 py-2 text-xs bg-slate-900/90 border border-slate-700/80 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition shadow-inner"
            />
            <span className="absolute right-2.5 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-slate-400 font-mono">
              ⌘K
            </span>
          </form>

          {/* Right: Actions, Notifications, Theme */}
          <div className="flex items-center space-x-3">
            {/* Live System Health pill */}
            <div className="hidden lg:flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-[11px] font-semibold text-emerald-400 shadow-sm shadow-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Live Market Feed: 100% Operational</span>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-800 transition"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cyan-500 text-[10px] font-bold text-white flex items-center justify-center border-2 border-[#0A1020]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#0D1527] border border-[#1C2B4D] shadow-2xl p-3.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                      Intelligence Alerts
                    </span>
                    <button
                      onClick={markAllRead}
                      className="text-[11px] text-cyan-400 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-xl border text-xs ${
                          n.unread
                            ? 'bg-cyan-950/30 border-cyan-500/30 text-cyan-200'
                            : 'bg-slate-900/40 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="flex justify-between font-semibold text-slate-200 mb-0.5">
                          <span>{n.title}</span>
                          <span className="text-[10px] text-slate-500">{n.time}</span>
                        </div>
                        <p className="text-[11px] leading-relaxed">{n.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Switcher */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-800 transition"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-400" />
              )}
            </button>

            {/* Header User Status / Action */}
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-sm shadow-cyan-500/20 uppercase">
                  {user.full_name ? user.full_name.split(' ').map(n => n[0]).join('').slice(0, 2) : user.username?.slice(0, 2) || 'U'}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-slate-200 leading-none">{user.full_name || user.username}</p>
                  <p className="text-[10px] text-cyan-400 font-medium">{user.location?.split(',')[0] || 'India'}</p>
                </div>
              </div>
            ) : (
              <NavLink
                to="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </NavLink>
            )}
          </div>
        </header>

        {/* Mobile Slide-out Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex">
            <div className="w-72 bg-[#0A1020] border-r border-[#1C2B4D] h-full flex flex-col p-4 overflow-y-auto">
              <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-800">
                <span className="font-bold text-cyan-400 text-base">TalentTrail Menu</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4 flex-1">
                {NAV_SECTIONS.map((sec, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {sec.title}
                    </div>
                    {sec.items.map((item) => (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center px-3 py-2 rounded-xl text-xs font-semibold ${
                          location.pathname === item.path
                            ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/40'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <item.icon className="w-4 h-4 mr-2 text-cyan-400" />
                        {item.name}
                      </NavLink>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Page Content Scrollable Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>

        {/* Global Floating AI Assistant */}
        <AIAssistantWidget />
      </div>
    </div>
  );
}
