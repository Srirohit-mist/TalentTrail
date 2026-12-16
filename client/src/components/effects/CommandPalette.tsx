import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, LayoutDashboard, Dna, Compass, Map, Route, Bot, FileText,
  Lightbulb, Mic, Briefcase, BarChart3, TrendingUp, UserCircle, Sun, Moon,
  Orbit, Cpu, Target, Users, IndianRupee
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

const COMMANDS = [
  { label: 'Dashboard Overview', to: '/dashboard', icon: LayoutDashboard, group: 'Core' },
  { label: 'Daily Career Missions & Badges', to: '/missions', icon: Target, group: 'Core' },
  { label: '3D Career Galaxy (Three.js)', to: '/galaxy', icon: Orbit, group: 'Intelligence' },
  { label: 'AI Career Twin Simulator', to: '/career-twin', icon: Cpu, group: 'Intelligence' },
  { label: 'Career DNA Analysis', to: '/career-dna', icon: Dna, group: 'Intelligence' },
  { label: 'Career Recommendations & Demand Forecast', to: '/careers', icon: Compass, group: 'Intelligence' },
  { label: 'Compare Career Roles Side-by-Side', to: '/compare', icon: Compass, group: 'Intelligence' },
  { label: 'Skill Gap Analysis & Plan', to: '/skill-gap', icon: Map, group: 'Intelligence' },
  { label: '10 Career Roadmaps', to: '/roadmaps', icon: Route, group: 'Intelligence' },
  { label: 'India Industry Insights', to: '/insights', icon: TrendingUp, group: 'Market' },
  { label: 'AI Mentor Chat Assistant', to: '/assistant', icon: Bot, group: 'Assistant' },
  { label: 'Resume Lab & ATS PDF', to: '/resume-lab', icon: FileText, group: 'Tools' },
  { label: 'Project Recommender', to: '/projects', icon: Lightbulb, group: 'Tools' },
  { label: 'Interview Preparation Center', to: '/interviews', icon: Mic, group: 'Tools' },
  { label: 'Interactive Salary Explorer & Offer Lab', to: '/tools', icon: IndianRupee, group: 'Tools' },
  { label: 'Opportunity Hub & Scholarships', to: '/opportunities', icon: Briefcase, group: 'Market' },
  { label: 'Community Showcase Feed', to: '/community', icon: Users, group: 'Community' },
  { label: '20-Chart Analytics Center', to: '/analytics', icon: BarChart3, group: 'Data' },
  { label: 'Student Profile & Certificates', to: '/profile', icon: UserCircle, group: 'Account' },
];

export const CommandPalette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered = COMMANDS.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            className="glass-card relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[#FF5EA8]/45 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 light:border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-[#4B2BD6]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any TalentTrail India module... (Esc to close)"
                className="flex-1 bg-transparent text-sm text-white light:text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="rounded bg-white/10 light:bg-slate-200 px-2 py-0.5 text-[10px] text-slate-300 light:text-slate-700">ESC</kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.map((cmd) => (
                <button
                  key={cmd.to}
                  onClick={() => {
                    navigate(cmd.to);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-200 light:text-slate-800 hover:bg-[#FF5EA8]/20 hover:text-white light:hover:text-violet-900 transition cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <cmd.icon className="h-4 w-4 text-[#4B2BD6] light:text-cyan-700" />
                    {cmd.label}
                  </span>
                  <span className="text-[10px] text-slate-400 light:text-slate-500">{cmd.group}</span>
                </button>
              ))}

              <button
                onClick={() => {
                  toggleTheme();
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-200 light:text-slate-800 hover:bg-white/10 light:hover:bg-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-[#E08A00]" /> : <Moon className="h-4 w-4 text-[#FF5EA8]" />}
                  Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme
                </span>
                <span className="text-[10px] text-slate-400 light:text-slate-500">Theme</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
