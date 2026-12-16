import React, { useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { useAppStore } from '@/store/useAppStore';
import { api } from '@/lib/api';

const QUICK_PROMPTS = [
  'What should I learn next?',
  'Which internship should I apply for?',
  'How do I become a Data Scientist?',
  'How should I improve my resume?',
];

export const AssistantPage: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>(
    user?.assistantHistory?.length
      ? user.assistantHistory
      : [
          {
            role: 'assistant',
            content: `Namaste ${user?.name || 'Student'}! I am connected to your skills (${(user?.skills || []).map((s) => s.name).join(', ')}), resume history, study hours, and live Internshala/AICTE listings. How can I help you today?`,
          },
        ]
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/ai/assistant', { message: trimmed }, { timeout: 60000 });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'AI request timed out or failed. Please ensure you are signed in and try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <BadgePill tone="cyan">Gemini AI Career Assistant</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">Personalized Career Advisor</h1>
          <p className="text-sm text-slate-400">
            Reads your stored skills, target role, resume ATS diagnostics, learning logs, and matching Indian internships.
          </p>
        </div>
        <BadgePill tone="violet">Goal: {user?.preferences?.targetRole || 'AI Engineer'}</BadgePill>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium hover:border-[#6C47FF]/60 hover:bg-[#FFE27A]/10 transition cursor-pointer"
          >
            <Sparkles className="inline h-3 w-3 mr-1.5 text-[#4B2BD6]" />
            {q}
          </button>
        ))}
      </div>

      <GlassCard className="flex flex-col h-[540px] p-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-[#FF5EA8] to-[#4B2BD6] text-[#1B1433]'
                    : 'border border-white/10 bg-white/5 text-slate-200 light:text-slate-800'
                }`}
              >
                {m.content}
              </div>
              {m.role === 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
          {loading && <div className="text-xs text-[#4B2BD6] animate-pulse">Analyzing your MongoDB profile & Indian market telemetry...</div>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="border-t border-white/10 light:border-slate-200 p-4 flex gap-3 surface-panel"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about skills, Internshala/AICTE internships, Data Science roadmap, or resume..."
            className="field-control flex-1 rounded-xl px-4 py-2.5 text-sm"
          />
          <MagneticButton type="submit" disabled={loading}>
            <Send className="h-4 w-4" /> Send
          </MagneticButton>
        </form>
      </GlassCard>
    </div>
  );
};
