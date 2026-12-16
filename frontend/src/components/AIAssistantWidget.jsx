import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Bot,
  Send,
  X,
  Maximize2,
  ChevronDown,
  User,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { aiChat } from '../services/api';

export default function AIAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi! I am your **TalentTrail AI Co-Pilot**. Ask me about role requirements, resume optimization, or tactical salary negotiation!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { userProfile } = useUser();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleSend = async (textToSend = input) => {
    const text = textToSend.trim();
    if (!text || loading) return;

    const newMsgs = [...messages, { role: 'user', content: text }];
    setMessages(newMsgs);
    setInput('');
    setLoading(true);

    try {
      const res = await aiChat(newMsgs, {
        skills: userProfile.skills,
        targetRole: userProfile.targetRole,
        experienceYears: userProfile.experienceYears,
      });

      setMessages([...newMsgs, { role: 'assistant', content: res.reply }]);
    } catch (e) {
      setMessages([
        ...newMsgs,
        {
          role: 'assistant',
          content:
            "I'm operating in offline mode. Adding **AWS Cloud** and **PyTorch** provides the highest statistical match increase for your target role.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center space-x-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white font-bold text-xs shadow-2xl shadow-cyan-500/40 hover:shadow-cyan-500/60 transition-all duration-300 hover:scale-105 active:scale-95 border border-cyan-400/40"
        >
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-300 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
          </span>
          <Sparkles className="w-4 h-4 animate-spin [animation-duration:8s]" />
          <span className="tracking-wide">AI Co-Pilot</span>
        </button>
      )}

      {/* Floating Chat Modal / Drawer */}
      {isOpen && (
        <div className="w-[360px] sm:w-[400px] h-[520px] rounded-3xl bg-[#0F172A]/95 border border-cyan-500/30 shadow-2xl shadow-cyan-950/80 flex flex-col overflow-hidden backdrop-blur-xl animate-in slide-in-from-bottom-6 fade-in duration-200">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-[#131D33] to-[#1E293B] border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white flex items-center space-x-1.5">
                  <span>TalentTrail AI Co-Pilot</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
                </h4>
                <p className="text-[10px] text-slate-400">OpenRouter Career Intelligence</p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate('/copilot');
                }}
                title="Expand to Full AI Lab"
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick context pill */}
          <div className="px-4 py-1.5 bg-[#0A0F1D] border-b border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
            <span>Role: <strong className="text-cyan-400">{userProfile.targetRole || 'Data Scientist'}</strong></span>
            <span>Skills: <strong className="text-slate-300">{userProfile.skills.length} tracked</strong></span>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-start space-x-2 ${
                  m.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-cyan-600 text-white'
                  }`}
                >
                  {m.role === 'user' ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl p-3 text-[11px] leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white font-medium rounded-tr-none'
                      : 'bg-[#1E293B] text-slate-200 border border-slate-700/60 rounded-tl-none shadow'
                  }`}
                >
                  <div className="prose prose-invert prose-xs whitespace-pre-line max-w-none">
                    {m.content}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                  <Bot className="w-3 h-3 animate-spin" />
                </div>
                <div className="px-3 py-2 rounded-2xl bg-[#1E293B] text-[10px] text-slate-400 flex items-center space-x-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" />
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-1.5 bg-[#0B1120] border-t border-slate-800 flex items-center space-x-1.5 overflow-x-auto scrollbar-none">
            <button
              onClick={() => handleSend('What are the highest ROI skills to learn next?')}
              className="text-[10px] px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap transition"
            >
              🚀 High-ROI Skills
            </button>
            <button
              onClick={() => handleSend('Suggest 1 interview question for my target role')}
              className="text-[10px] px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap transition"
            >
              🎙️ Mock Question
            </button>
            <button
              onClick={() => handleSend('Salary negotiation tips for my role')}
              className="text-[10px] px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap transition"
            >
              💰 Salary Advice
            </button>
          </div>

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-[#111A2E] border-t border-slate-800 flex items-center space-x-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AI Co-Pilot..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#090E1A] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white disabled:opacity-40 transition"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
