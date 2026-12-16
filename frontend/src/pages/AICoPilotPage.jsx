import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Bot,
  Send,
  User,
  RefreshCw,
  Award,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ChevronRight,
  MessageSquare,
  HelpCircle,
  FileText,
  DollarSign,
  TrendingUp,
  Cpu,
  Zap,
  ExternalLink,
  BookOpen,
  ArrowRight,
  Clock,
  ShieldCheck,
  Download,
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import {
  aiChat,
  aiGenerateInterview,
  aiEvaluateInterview,
  aiGenerateCoverLetter,
  aiSalaryNegotiation,
  getAIStatus,
} from '../services/api';

const QUICK_PROMPTS = [
  'What are the 3 highest ROI skills I should learn next?',
  'How do I position my experience for a Senior Data Scientist role?',
  'Suggest a production-grade portfolio capstone project that proves my skills.',
  'What are the most common technical interview pitfalls in ML engineering?',
];

export default function AICoPilotPage() {
  const { userProfile } = useUser();
  const [activeTab, setActiveTab] = useState('chat'); // chat, interview, coverletter, salary
  const [aiStatus, setAiStatus] = useState(null);

  // --- Tab 1: Chat State ---
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello ${userProfile.name?.split(' ')[0] || 'there'}! 👋 I'm **TalentTrail AI**, your executive career mentor and quantitative labor advisor.\n\nI have synchronized with your current profile:\n- **Target Role**: \`${userProfile.targetRole || 'Data Scientist'}\`\n- **Verified Skills**: ${userProfile.skills.map((s) => `\`${s}\``).join(', ')}\n- **Experience**: \`${userProfile.experienceYears || 2} years\`\n\nAsk me anything about market demand, interview strategy, resume optimization, or tactical salary negotiation!`,
      source: 'initial',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // --- Tab 2: Mock Interview State ---
  const [interviewRole, setInterviewRole] = useState(userProfile.targetRole || 'Data Scientist');
  const [interviewDifficulty, setInterviewDifficulty] = useState('Mid-Senior');
  const [interviewQuestions, setInterviewQuestions] = useState([]);
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [selectedQuestionIndex, setSelectedQuestionIndex] = useState(0);
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [evaluatingAnswer, setEvaluatingAnswer] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);

  // --- Tab 3: Cover Letter State ---
  const [coverJobTitle, setCoverJobTitle] = useState(userProfile.targetRole || 'Data Scientist');
  const [coverCompany, setCoverCompany] = useState('Stripe');
  const [coverJobDesc, setCoverJobDesc] = useState(
    'Seeking a Senior Data Scientist to architect machine learning pipelines, optimize customer conversion models, and collaborate with engineering teams on production ML services.'
  );
  const [coverLetterResult, setCoverLetterResult] = useState(null);
  const [generatingCover, setGeneratingCover] = useState(false);
  const [copiedCover, setCopiedCover] = useState(false);

  // --- Tab 4: Salary Negotiation State ---
  const [negRole, setNegRole] = useState(userProfile.targetRole || 'Data Scientist');
  const [negOfferedSalary, setNegOfferedSalary] = useState(165000);
  const [negLocation, setNegLocation] = useState('San Francisco, CA');
  const [negResult, setNegResult] = useState(null);
  const [generatingNeg, setGeneratingNeg] = useState(false);

  // Check AI Subsystem Status
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const s = await getAIStatus();
        setAiStatus(s);
      } catch (err) {
        console.warn('AI status check:', err);
      }
    };
    fetchStatus();
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  // Handle Send Chat
  const handleSendMessage = async (textToSend = inputMessage) => {
    const text = textToSend.trim();
    if (!text || chatLoading) return;

    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setInputMessage('');
    setChatLoading(true);

    try {
      const res = await aiChat(newMessages, {
        skills: userProfile.skills,
        targetRole: userProfile.targetRole || 'Data Scientist',
        experienceYears: userProfile.experienceYears || 2,
        name: userProfile.name || 'Candidate',
      });

      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: res.reply,
          source: res.source,
          model: res.model,
          followups: res.suggested_followups,
        },
      ]);
    } catch (err) {
      console.error(err);
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content:
            "I'm currently operating in offline mode, but I can confirm that focusing on **Cloud Deployment (AWS/GCP)** and **PyTorch Deep Learning** will yield the highest immediate ROI for your target role.",
          source: 'offline-fallback',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Generate Mock Interview
  const handleGenerateQuestions = async () => {
    try {
      setGeneratingQuestions(true);
      setEvaluationResult(null);
      setCandidateAnswer('');
      const res = await aiGenerateInterview(interviewRole, userProfile.skills, interviewDifficulty);
      setInterviewQuestions(res.questions || []);
      setSelectedQuestionIndex(0);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingQuestions(false);
    }
  };

  // Evaluate Candidate Answer
  const handleEvaluateAnswer = async () => {
    const activeQ = interviewQuestions[selectedQuestionIndex];
    if (!activeQ || !candidateAnswer.trim() || evaluatingAnswer) return;

    try {
      setEvaluatingAnswer(true);
      const res = await aiEvaluateInterview(activeQ.question, candidateAnswer, interviewRole);
      setEvaluationResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setEvaluatingAnswer(false);
    }
  };

  // Generate Cover Letter
  const handleGenerateCoverLetter = async (e) => {
    e.preventDefault();
    if (!coverJobTitle || !coverCompany || generatingCover) return;

    try {
      setGeneratingCover(true);
      const res = await aiGenerateCoverLetter({
        jobTitle: coverJobTitle,
        company: coverCompany,
        jobDescription: coverJobDesc,
        profileContext: {
          name: userProfile.name,
          skills: userProfile.skills,
          experienceYears: userProfile.experienceYears,
        },
      });
      setCoverLetterResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingCover(false);
    }
  };

  // Generate Salary Strategy
  const handleGenerateNegotiation = async (e) => {
    e.preventDefault();
    try {
      setGeneratingNeg(true);
      const res = await aiSalaryNegotiation({
        targetRole: negRole,
        predictedSalary: Number(negOfferedSalary),
        location: negLocation,
        userSkills: userProfile.skills,
      });
      setNegResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingNeg(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedCover(true);
    setTimeout(() => setCopiedCover(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Status Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/25">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              TalentTrail AI Career Co-Pilot & Mock Lab
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            Powered by OpenRouter LLMs. Autonomous career advisory, deep ATS resume optimization, mock interview grading, and tactical salary negotiations.
          </p>
        </div>

        {/* Status Pill */}
        <div className="flex items-center space-x-3 bg-[#131D33]/90 border border-[#1F2E4D] px-4 py-2.5 rounded-2xl shadow-md">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-semibold text-emerald-400">
              {aiStatus?.provider || 'OpenRouter'} AI Online
            </span>
          </div>
          <span className="text-xs text-slate-600">|</span>
          <span className="text-xs text-slate-400 truncate max-w-[140px]" title={aiStatus?.default_model}>
            {aiStatus?.default_model || 'cohere/north-mini-code'}
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'chat'
              ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>Strategic Career Mentor</span>
        </button>

        <button
          onClick={() => setActiveTab('interview')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'interview'
              ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Interactive Mock Interview Lab</span>
        </button>

        <button
          onClick={() => setActiveTab('coverletter')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'coverletter'
              ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>AI Cover Letter & Elevator Pitch</span>
        </button>

        <button
          onClick={() => setActiveTab('salary')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'salary'
              ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Salary Negotiation Battlecard</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: STRATEGIC CAREER MENTOR CHAT                                      */}
      {/* ========================================================================= */}
      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Chat Console */}
          <div className="lg:col-span-3 flex flex-col h-[650px] rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-2xl overflow-hidden">
            {/* Chat Messages */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex items-start space-x-3 ${
                    m.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white'
                    }`}
                  >
                    {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div
                    className={`max-w-[82%] rounded-2xl p-4 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white font-medium rounded-tr-none'
                        : 'bg-[#0E172A] border border-[#1E293B] text-slate-200 rounded-tl-none shadow-md'
                    }`}
                  >
                    <div className="prose prose-invert prose-xs max-w-none whitespace-pre-line">
                      {m.content}
                    </div>

                    {m.followups && m.followups.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-800 space-y-1.5">
                        <p className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                          Suggested Deep Dives:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {m.followups.map((f, fIdx) => (
                            <button
                              key={fIdx}
                              onClick={() => handleSendMessage(f)}
                              className="text-[11px] px-2.5 py-1 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-500/30 transition text-left"
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                    <Bot className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl bg-[#0E172A] border border-[#1E293B] flex items-center space-x-2">
                    <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" />
                    <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.2s]" />
                    <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.4s]" />
                    <span className="text-[11px] text-slate-400 ml-2">Consulting labor intelligence...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts Bar */}
            <div className="p-3 bg-[#0E172A]/80 border-t border-slate-800/80 overflow-x-auto flex items-center space-x-2 scrollbar-none">
              <span className="text-[10px] uppercase font-bold text-slate-500 whitespace-nowrap pl-2">
                Quick Prompts:
              </span>
              {QUICK_PROMPTS.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p)}
                  disabled={chatLoading}
                  className="text-[11px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 whitespace-nowrap transition"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-4 bg-[#111A2E] border-t border-[#1F2E4D] flex items-center space-x-3"
            >
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask TalentTrail AI about market trends, interview questions, resume review..."
                className="flex-1 px-4 py-3 rounded-xl bg-[#0B1220] border border-[#1E293B] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
              />
              <button
                type="submit"
                disabled={chatLoading || !inputMessage.trim()}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center space-x-1.5 transition shadow-lg shadow-cyan-500/20"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Profile Sidebar Context */}
          <div className="space-y-4">
            <div className="p-5 rounded-3xl bg-[#131D33]/80 border border-[#1F2E4D] space-y-4 shadow-xl">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                <User className="w-4 h-4 text-cyan-400" />
                <span>Active Profile Context</span>
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">Target Role</span>
                  <span className="font-semibold text-cyan-400">{userProfile.targetRole || 'Data Scientist'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-slate-400">Experience</span>
                  <span className="font-semibold text-white">{userProfile.experienceYears || 2} Years</span>
                </div>
                <div className="py-1.5">
                  <span className="text-slate-400 block mb-1.5">Verified Skills ({userProfile.skills.length})</span>
                  <div className="flex flex-wrap gap-1">
                    {userProfile.skills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-cyan-950/40 text-cyan-300 border border-cyan-800/40 text-[10px] font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-gradient-to-br from-indigo-950/40 to-cyan-950/30 border border-indigo-500/30 space-y-3">
              <div className="flex items-center space-x-2 text-indigo-400 text-xs font-bold">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>AI Advisory Capabilities</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                TalentTrail AI cross-references your skills against 1,200+ live market listings and regression models to deliver actionable advice on:
              </p>
              <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
                <li>Counterfactual skill-addition simulations</li>
                <li>Salary band anchoring with prediction intervals</li>
                <li>ATS keyword density & XYZ formula rewrites</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: INTERACTIVE MOCK INTERVIEW LAB                                    */}
      {/* ========================================================================= */}
      {activeTab === 'interview' && (
        <div className="space-y-6">
          {/* Controls */}
          <div className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Target Role
                </label>
                <select
                  value={interviewRole}
                  onChange={(e) => setInterviewRole(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Data Scientist">Data Scientist</option>
                  <option value="Machine Learning Engineer">Machine Learning Engineer</option>
                  <option value="Data Engineer">Data Engineer</option>
                  <option value="Data Analyst">Data Analyst</option>
                  <option value="AI Research Engineer">AI Research Engineer</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Difficulty Level
                </label>
                <select
                  value={interviewDifficulty}
                  onChange={(e) => setInterviewDifficulty(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Entry-Level">Entry-Level (1-2 yrs)</option>
                  <option value="Mid-Senior">Mid-Senior (3-5 yrs)</option>
                  <option value="Staff/Principal">Staff / Principal (6+ yrs)</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerateQuestions}
              disabled={generatingQuestions}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold flex items-center space-x-2 transition shadow-lg shadow-cyan-500/25"
            >
              {generatingQuestions ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Interview Board...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate 3 Mock Questions</span>
                </>
              )}
            </button>
          </div>

          {/* Questions Grid */}
          {interviewQuestions.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {interviewQuestions.map((q, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setSelectedQuestionIndex(idx);
                    setEvaluationResult(null);
                  }}
                  className={`p-5 rounded-2xl cursor-pointer transition border ${
                    selectedQuestionIndex === idx
                      ? 'bg-cyan-950/40 border-cyan-500/80 shadow-lg shadow-cyan-500/20'
                      : 'bg-[#131D33]/70 border-[#1F2E4D] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-bold uppercase">
                      {q.type}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">Q{idx + 1}</span>
                  </div>
                  <h4 className="text-xs font-semibold text-white line-clamp-3 mb-2">{q.question}</h4>
                  <p className="text-[10px] text-slate-400">Focus: {q.focus_area}</p>
                </div>
              ))}
            </div>
          )}

          {/* Active Question Practice Arena */}
          {interviewQuestions.length > 0 && (
            <div className="p-6 md:p-8 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-2xl space-y-6">
              <div>
                <div className="flex items-center space-x-2 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-1">
                  <span>Question {selectedQuestionIndex + 1} of 3</span>
                  <span>•</span>
                  <span>{interviewQuestions[selectedQuestionIndex]?.type}</span>
                </div>
                <h3 className="text-base font-bold text-white leading-relaxed">
                  {interviewQuestions[selectedQuestionIndex]?.question}
                </h3>

                {interviewQuestions[selectedQuestionIndex]?.sample_hints && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start space-x-2">
                    <HelpCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-[11px] text-slate-300">
                      <span className="font-semibold text-amber-300">Bar Raiser Hints: </span>
                      {interviewQuestions[selectedQuestionIndex].sample_hints.join(' • ')}
                    </div>
                  </div>
                )}
              </div>

              {/* Answer Input */}
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
                  Your Answer (Use the STAR framework: Situation, Task, Action, Result):
                </label>
                <textarea
                  rows={6}
                  value={candidateAnswer}
                  onChange={(e) => setCandidateAnswer(e.target.value)}
                  placeholder="Draft your structured technical or behavioral response here..."
                  className="w-full px-4 py-3 rounded-2xl bg-[#0E172A] border border-[#1E293B] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-sans leading-relaxed"
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleEvaluateAnswer}
                  disabled={evaluatingAnswer || !candidateAnswer.trim()}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-50 text-white text-xs font-bold flex items-center space-x-2 transition shadow-lg shadow-emerald-500/25"
                >
                  {evaluatingAnswer ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Grading Response & Computing Rubric...</span>
                    </>
                  ) : (
                    <>
                      <Award className="w-4 h-4" />
                      <span>Submit for AI Bar-Raiser Grading</span>
                    </>
                  )}
                </button>
              </div>

              {/* Evaluation Result */}
              {evaluationResult && (
                <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/40 space-y-5 animate-in fade-in duration-300">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                        Evaluation Verdict
                      </span>
                      <div className="flex items-center space-x-3 mt-1">
                        <span className="text-2xl font-black text-cyan-400">
                          {evaluationResult.score}/100
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold border ${
                            evaluationResult.score >= 80
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                          }`}
                        >
                          {evaluationResult.verdict || 'Hire'}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-400 max-w-md bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                      <span className="font-semibold text-slate-200">Coaching Tip: </span>
                      {evaluationResult.coaching_tip}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h5 className="text-xs font-bold text-emerald-400 flex items-center space-x-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Demonstrated Strengths</span>
                      </h5>
                      <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                        {evaluationResult.strengths?.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h5 className="text-xs font-bold text-amber-400 flex items-center space-x-1.5">
                        <AlertCircle className="w-4 h-4" />
                        <span>Areas for Improvement</span>
                      </h5>
                      <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                        {evaluationResult.areas_for_improvement?.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {evaluationResult.exemplar_model_answer && (
                    <div className="p-4 rounded-xl bg-cyan-950/30 border border-cyan-800/40 space-y-2">
                      <h5 className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Staff-Level Model Answer</span>
                      </h5>
                      <p className="text-xs text-slate-300 leading-relaxed italic">
                        "{evaluationResult.exemplar_model_answer}"
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: AI COVER LETTER & ELEVATOR PITCH                                   */}
      {/* ========================================================================= */}
      {activeTab === 'coverletter' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Form */}
          <div className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>Target Opportunity Details</span>
            </h3>

            <form onSubmit={handleGenerateCoverLetter} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Job Title
                </label>
                <input
                  type="text"
                  value={coverJobTitle}
                  onChange={(e) => setCoverJobTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={coverCompany}
                  onChange={(e) => setCoverCompany(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Job Description / Role Requirements
                </label>
                <textarea
                  rows={4}
                  value={coverJobDesc}
                  onChange={(e) => setCoverJobDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={generatingCover}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold flex items-center justify-center space-x-2 transition shadow-lg shadow-cyan-500/25"
              >
                {generatingCover ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Writing Tailored Cover Letter...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Cover Letter & Pitch</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Generated Result Output */}
          <div className="lg:col-span-2 space-y-4">
            {coverLetterResult ? (
              <div className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-6 animate-in fade-in">
                {/* 30-Second Elevator Pitch */}
                <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider flex items-center space-x-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>30-Second Recruiter Phone Pitch</span>
                  </span>
                  <p className="text-xs text-slate-200 leading-relaxed font-medium">
                    "{coverLetterResult.elevator_pitch}"
                  </p>
                </div>

                {/* Key Match Highlights */}
                {coverLetterResult.key_match_highlights && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Strategic Match Highlights:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {coverLetterResult.key_match_highlights.map((h, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px]"
                        >
                          ✓ {h}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Full Cover Letter Body */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Formal Cover Letter
                    </span>
                    <button
                      onClick={() => copyToClipboard(coverLetterResult.cover_letter)}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 flex items-center space-x-1 transition"
                    >
                      {copiedCover ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCover ? 'Copied!' : 'Copy Letter'}</span>
                    </button>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#0E172A] border border-[#1E293B] text-xs text-slate-200 leading-relaxed whitespace-pre-line font-serif">
                    {coverLetterResult.cover_letter}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[350px] p-8 rounded-3xl bg-[#131D33]/40 border border-dashed border-[#1F2E4D] flex flex-col items-center justify-center text-center space-y-3">
                <FileText className="w-10 h-10 text-slate-600" />
                <p className="text-xs text-slate-400 max-w-sm">
                  Enter target role & company details on the left to generate an executive-calibrated cover letter and 30-second phone pitch.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: SALARY NEGOTIATION BATTLECARD                                      */}
      {/* ========================================================================= */}
      {activeTab === 'salary' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Negotiation Input Form */}
          <div className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Offer Benchmark Parameters</span>
            </h3>

            <form onSubmit={handleGenerateNegotiation} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Target Role
                </label>
                <input
                  type="text"
                  value={negRole}
                  onChange={(e) => setNegRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Offered Base Salary ($ USD)
                </label>
                <input
                  type="number"
                  value={negOfferedSalary}
                  onChange={(e) => setNegOfferedSalary(e.target.value)}
                  step="5000"
                  className="w-full px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  Geographic Location
                </label>
                <input
                  type="text"
                  value={negLocation}
                  onChange={(e) => setNegLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E172A] border border-[#1E293B] text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={generatingNeg}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-center space-x-2 transition shadow-lg shadow-emerald-500/25"
              >
                {generatingNeg ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Modeling Negotiation Strategy...</span>
                  </>
                ) : (
                  <>
                    <DollarSign className="w-4 h-4" />
                    <span>Generate Negotiation Battlecard</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Negotiation Strategy Output */}
          <div className="lg:col-span-2 space-y-4">
            {negResult ? (
              <div className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-6 animate-in fade-in">
                {/* Target Anchors */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30">
                    <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                      Target Anchor Salary (Counter)
                    </span>
                    <p className="text-2xl font-black text-white mt-1">
                      ${negResult.target_anchor_salary?.toLocaleString()} USD
                    </p>
                    <span className="text-[10px] text-emerald-300">+8-12% above initial offer</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Walk-Away Baseline Floor
                    </span>
                    <p className="text-2xl font-black text-slate-300 mt-1">
                      ${negResult.walk_away_salary?.toLocaleString()} USD
                    </p>
                    <span className="text-[10px] text-slate-500">Minimum acceptable band</span>
                  </div>
                </div>

                {/* Talking Points */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>High-Leverage Talking Points</span>
                  </h4>
                  <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
                    {negResult.talking_points?.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>

                {/* Email Script */}
                {negResult.counter_offer_email_script && (
                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Ready-to-Send Counter Offer Email Template
                    </span>
                    <div className="p-4 rounded-2xl bg-[#0E172A] border border-[#1E293B] text-xs text-slate-200 leading-relaxed whitespace-pre-line font-mono">
                      {negResult.counter_offer_email_script}
                    </div>
                  </div>
                )}

                {/* Non-Salary Levers */}
                {negResult.non_salary_levers && (
                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Non-Salary Value Levers to Request:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {negResult.non_salary_levers.map((lever, idx) => (
                        <div
                          key={idx}
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300 flex items-center space-x-2"
                        >
                          <span className="text-cyan-400 font-bold">•</span>
                          <span>{lever}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full min-h-[350px] p-8 rounded-3xl bg-[#131D33]/40 border border-dashed border-[#1F2E4D] flex flex-col items-center justify-center text-center space-y-3">
                <DollarSign className="w-10 h-10 text-slate-600" />
                <p className="text-xs text-slate-400 max-w-sm">
                  Specify your target role and current offer parameters to generate data-backed negotiation scripts, anchor values, and secondary perks.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
