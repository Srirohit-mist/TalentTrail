import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Send, Sparkles, Maximize2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

const QUICK_PROMPTS = [
  'What should I learn next?',
  'Which internship should I apply for?',
  'How do I improve my ATS score?',
];

export const FloatingAIMentor: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    {
      role: 'assistant',
      content: `Hi ${user?.name?.split(' ')[0] || 'there'}! I have full context on your ${user?.preferences?.targetRole || 'target role'}, skills, and resume. Ask me anything about roadmaps, internships, or salaries.`,
    },
  ]);

  if (!user || location.pathname === '/assistant') return null;

  const ask = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    try {
      const { data } = await api.post('/ai/assistant', { message: text }, { timeout: 60000 });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'AI Mentor is currently busy. Try opening the full AI Assistant workspace.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="glass-card mb-3 flex w-[92vw] max-w-[390px] flex-col overflow-hidden rounded-2xl border border-[#E08A00]/35 shadow-[0_24px_64px_rgba(7,11,20,0.75)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#E08A00]/20 via-[#FF5EA8]/20 to-[#FFCB3D]/20 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] text-[#1B1433] shadow-md">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    AI Mentor Copilot
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1FA97A] animate-pulse" />
                  </div>
                  <div className="text-[10px] text-slate-400">Context: {user.preferences?.targetRole || 'Career Track'}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setOpen(false);
                    navigate('/assistant');
                  }}
                  title="Expand full workspace"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Mentor"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto p-3.5 space-y-2.5 text-xs">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]'
                        : 'surface-sub text-slate-200 light:text-slate-800'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="surface-sub rounded-2xl px-3.5 py-2 text-[11px] text-[#4B2BD6] flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 animate-spin" /> Synthesizing guidance...
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 px-3 pt-2 pb-1 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  onClick={() => ask(qp)}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-300 hover:border-[#6C47FF]/50 hover:text-white light:text-slate-700 cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask();
              }}
              className="flex items-center gap-2 border-t border-white/10 p-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AI Mentor anything..."
                className="field-control flex-1 rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] text-[#1B1433] disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] px-4 py-2.5 text-xs font-semibold text-[#1B1433] shadow-[0_8px_32px_rgba(255, 94, 168,0.45)] cursor-pointer border border-white/20"
      >
        <Sparkles className="h-4 w-4 animate-pulse" />
        <span className="hidden sm:inline">{open ? 'Close AI Mentor' : 'AI Mentor'}</span>
      </motion.button>
    </div>
  );
};
