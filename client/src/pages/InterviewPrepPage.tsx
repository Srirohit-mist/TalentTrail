import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mic, MicOff, Volume2, Sparkles, CheckCircle2, Send, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill, CircularRing } from '@/components/ui/Primitives';
import { useAppStore } from '@/store/useAppStore';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';
import { InterviewReportItem } from '@/types';

export const InterviewPrepPage: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const queryClient = useQueryClient();
  const ct = useChartTheme();

  const [role, setRole] = useState(user?.preferences?.targetRole || 'AI Engineer');
  const [category, setCategory] = useState<'Technical' | 'HR' | 'Domain'>('Technical');
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [report, setReport] = useState<InterviewReportItem | null>(null);

  const { data: questionsData } = useQuery({
    queryKey: ['interview-questions', role, category],
    queryFn: async () => (await api.get(`/ai/interview/questions?role=${encodeURIComponent(role)}&category=${category}`)).data,
  });

  const { data: historyData } = useQuery({
    queryKey: ['interview-reports', user?._id],
    queryFn: async () => (await api.get('/ai/interview/reports')).data as { reports: InterviewReportItem[] },
    enabled: Boolean(user),
  });

  const questions: string[] = questionsData?.questions || ['Explain a scalable architecture you built.'];
  const currentQuestion = questions[qIndex % questions.length];

  const speakPrompt = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(currentQuestion));
    }
  };

  const toggleMic = () => {
    const Win = window as unknown as {
      SpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; onend: () => void; start: () => void };
      webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; onend: () => void; start: () => void };
    };
    const SR = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!SR) {
      setErrorMsg('Voice input is not supported in this browser. Please type your answer instead.');
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = true;
    rec.onresult = (e) => setAnswer(Array.from(e.results).map((r) => r[0].transcript).join(' '));
    rec.onerror = () => {
      setListening(false);
      setErrorMsg('Voice input could not start. Check microphone permission or type your answer instead.');
    };
    rec.onend = () => setListening(false);
    setErrorMsg('');
    setListening(true);
    rec.start();
  };

  const submitAnswer = async () => {
    if (!answer.trim() || evaluating) return;
    setEvaluating(true);
    setErrorMsg('');
    try {
      const { data } = await api.post(
        '/ai/interview/evaluate',
        { role, category, question: currentQuestion, answer },
        { timeout: 60000 }
      );
      setReport(data.report);
      queryClient.invalidateQueries({ queryKey: ['interview-reports'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
    } catch (error) {
      console.error(error);
      setErrorMsg('Evaluation failed or timed out. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  const history = historyData?.reports || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="pink">Interview Preparation Center</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">Technical, HR & Domain Mock Interviews</h1>
          <p className="text-sm text-slate-400">Practice structured rounds, store persistent score reports in MongoDB, and track improvements.</p>
        </div>

        <div className="flex gap-2">
          {(['Technical', 'HR', 'Domain'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat);
                setReport(null);
              }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                category === cat ? 'bg-gradient-to-r from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]' : 'border border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select value={role} onChange={(e) => setRole(e.target.value)} className="select-control rounded-xl px-3.5 py-2 text-xs">
              <option>AI Engineer</option>
              <option>Data Scientist</option>
              <option>Software Engineer</option>
              <option>Full Stack Developer</option>
              <option>Cloud Engineer</option>
              <option>Cyber Security Analyst</option>
              <option>Data Analyst</option>
              <option>Product Manager</option>
            </select>

            <div className="flex gap-2">
              <MagneticButton size="sm" variant="secondary" onClick={speakPrompt}>
                <Volume2 className="h-4 w-4 text-[#4B2BD6]" /> Read Prompt
              </MagneticButton>
              <MagneticButton size="sm" variant="ghost" onClick={() => { setQIndex((i) => i + 1); setAnswer(''); setReport(null); }}>
                Next Question
              </MagneticButton>
            </div>
          </div>

          <div className="rounded-2xl border border-[#FF5EA8]/40 bg-[#FF5EA8]/10 p-5">
            <div className="text-[11px] uppercase tracking-wider text-[#B0246A] mb-1">{category} Question #{(qIndex % questions.length) + 1}</div>
            <p className="font-display text-lg font-semibold">{currentQuestion}</p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Your Answer</span>
              <button type="button" onClick={toggleMic} className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs border cursor-pointer ${listening ? 'border-[#E8364B] bg-[#E8364B]/20 text-[#B4223A]' : 'border-[#6C47FF]/40 bg-[#FFCB3D]/15 text-[#4B2BD6]'}`}>
                {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {listening ? 'Stop Mic' : 'Voice Answer'}
              </button>
            </div>

            <textarea
              rows={7}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write or speak your structured engineering / STAR response..."
              className="field-control w-full rounded-xl p-3.5 text-sm"
            />
            {errorMsg && <div className="text-xs text-[#B4223A]">{errorMsg}</div>}

            <MagneticButton onClick={submitAnswer} disabled={evaluating || !answer.trim()} className="w-full">
              <Send className="h-4 w-4" /> {evaluating ? 'Evaluating...' : 'Submit & Save Performance Report'}
            </MagneticButton>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5 space-y-5">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#4B2BD6]" /> Performance Report
          </h2>
          {report ? (
            <div className="space-y-4">
              {report.verdict && (
                <div className="rounded-xl border-2 border-[#1B1433]/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200">
                  Verdict: {report.verdict}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <CircularRing value={report.overallScore} label="Overall" color="#1FA97A" size={88} />
                <CircularRing value={report.technicalScore} label="Technical" color="#FF5EA8" size={88} />
                <CircularRing value={report.communicationScore} label="Communication" color="#FFCB3D" size={88} />
                <CircularRing value={report.domainScore} label="Domain Fit" color="#FF7B47" size={88} />
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-[#1FA97A]">Strengths</div>
                {report.strengths?.length ? (
                  report.strengths.map((s, i) => <div key={i} className="flex gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#1FA97A] shrink-0" /> {s}</div>)
                ) : (
                  <div className="text-slate-400">None detected — the answer did not show any of the strengths this check looks for.</div>
                )}
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-[#E08A00]">Suggested Improvements</div>
                {report.improvements.map((s, i) => <div key={i}>• {s}</div>)}
              </div>
              <div className="rounded-xl bg-white/5 p-3 text-xs">
                <div className="font-semibold text-[#4B2BD6] mb-1">Ideal Answer Structure</div>
                <p className="text-slate-300">{report.idealAnswer}</p>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-400">
              Complete a mock answer to save and view your evaluation report.
            </div>
          )}
        </GlassCard>
      </div>

      {history.length > 0 && (
        <GlassCard className="space-y-4">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#1FA97A]" /> Stored Interview Performance Trend ({history.length} Sessions)
          </h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[...history].reverse().map((h, i) => ({ session: `#${i + 1} ${h.category}`, overall: h.overallScore, technical: h.technicalScore }))}>
                <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                <XAxis dataKey="session" stroke={ct.axisStroke} fontSize={11} />
                <YAxis domain={[0, 100]} stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Area type="monotone" dataKey="overall" stroke="#1FA97A" fill="#1FA97A" fillOpacity={0.25} />
                <Area type="monotone" dataKey="technical" stroke="#FF5EA8" fill="#FF5EA8" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      )}
    </div>
  );
};
