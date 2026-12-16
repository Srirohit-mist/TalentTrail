import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Target, AlertTriangle, Sparkles, Award, TrendingUp, CalendarClock,
  FileText, Mic, BarChart3, ArrowRight, Plus, CheckCircle2, Bot, ExternalLink,
  Orbit, Cpu, Users
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip
} from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill, CircularRing } from '@/components/ui/Primitives';
import { useAppStore } from '@/store/useAppStore';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';

export const DashboardPage: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const ct = useChartTheme();

  const [studyTopic, setStudyTopic] = useState('');
  const [studyHours, setStudyHours] = useState('2');
  const [logSaved, setLogSaved] = useState(false);

  const { data: dash, isLoading } = useQuery({
    // Scoped by account so one user's dashboard can never be reused for another.
    queryKey: ['dashboard-live', user?._id],
    queryFn: async () => (await api.get('/analytics/dashboard')).data,
    enabled: Boolean(user),
  });

  const logSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studyTopic.trim()) return;
    await api.post('/user/learning-log', {
      topic: studyTopic,
      skillName: user?.skills?.[0]?.name || 'General',
      hours: Number(studyHours) || 1.5,
    });
    setStudyTopic('');
    setLogSaved(true);
    setTimeout(() => setLogSaved(false), 2500);
    queryClient.invalidateQueries({ queryKey: ['dashboard-live'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
  };

  if (isLoading || !dash) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="glass-card h-48 rounded-2xl animate-pulse" />)}
      </div>
    );
  }

  const {
    currentCareerGoal,
    careerReadiness,
    skillGaps,
    recommendedSkills,
    recommendedCertifications,
    trendingOpportunities,
    upcomingDeadlines,
    resumeStrength,
    interviewReadiness,
    weeklyInsights,
  } = dash;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            {(user?.degree || user?.branch) && (
              <BadgePill tone="violet">{user?.degree} {user?.degree && user?.branch ? '•' : ''} {user?.branch}</BadgePill>
            )}
            {(user?.city || user?.state) && (
              <BadgePill tone="cyan">{[user?.city, user?.state].filter(Boolean).join(', ')}</BadgePill>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Welcome, <span className="aurora-gradient-text">{user?.name}</span>
          </h1>
          <p className="text-sm text-slate-400">
            {user?.college ? `${user.college}${user?.graduationYear ? ` (${user.graduationYear})` : ''}` : 'Your profile'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <MagneticButton size="sm" variant="secondary" onClick={() => navigate('/assistant')}>
            <Bot className="h-4 w-4 text-[#4B2BD6]" /> AI Career Assistant
          </MagneticButton>
          <MagneticButton size="sm" onClick={() => navigate('/analytics')}>
            <BarChart3 className="h-4 w-4" /> 20-Chart Analytics Center
          </MagneticButton>
        </div>
      </div>

      {/* Quick Intelligence Modules Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: '3D Career Galaxy', sub: 'Three.js Orbit Explorer', to: '/galaxy', icon: Orbit, tone: 'text-[#4B2BD6]' },
          { label: 'AI Career Twin', sub: 'Simulate +₹ LPA Uplift', to: '/career-twin', icon: Cpu, tone: 'text-[#FF5EA8]' },
          { label: 'Daily Missions & Badges', sub: 'Streak & Milestones', to: '/missions', icon: Target, tone: 'text-[#1FA97A]' },
          { label: 'Community Showcase', sub: 'SIH & Peer Builds', to: '/community', icon: Users, tone: 'text-[#FF7B47]' },
        ].map((item) => (
          <GlassCard
            key={item.to}
            onClick={() => navigate(item.to)}
            className="p-3.5 cursor-pointer hover:border-[#6C47FF]/50 transition flex items-center gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 border border-white/10">
              <item.icon className={`h-4 w-4 ${item.tone}`} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{item.label}</div>
              <div className="text-[11px] text-slate-400 truncate">{item.sub}</div>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Row 1: 1. Current Career Goal & 2. Career Readiness Score */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-[#4B2BD6]" /> Current Career Goal
              </span>
              <h2 className="font-display text-2xl font-bold mt-1">{currentCareerGoal.targetRole}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Target Timeline: {currentCareerGoal.timelineMonths} Months • {currentCareerGoal.workMode}
              </p>
            </div>
            {currentCareerGoal.salaryRangeINR && (
              <BadgePill tone="emerald">{currentCareerGoal.salaryRangeINR}</BadgePill>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="surface-sub rounded-xl p-3">
              <div className="text-slate-400">Target CTC</div>
              <div className="font-bold text-sm mt-0.5 text-[#1FA97A]">₹{currentCareerGoal.targetSalaryLPA} LPA</div>
            </div>
            <div className="surface-sub rounded-xl p-3">
              <div className="text-slate-400">India Demand</div>
              <div className="font-bold text-sm mt-0.5 text-[#4B2BD6]">{currentCareerGoal.demandScore}/100</div>
            </div>
            <div className="surface-sub rounded-xl p-3">
              <div className="text-slate-400">Top Hubs</div>
              <div className="font-semibold mt-0.5 truncate">{currentCareerGoal.topCitiesIndia.slice(0, 2).join(', ')}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {currentCareerGoal.slug && (
              <MagneticButton size="sm" onClick={() => navigate(`/skill-gap?career=${currentCareerGoal.slug}`)}>
                View Roadmap <ArrowRight className="h-3.5 w-3.5" />
              </MagneticButton>
            )}
            <MagneticButton size="sm" variant="ghost" onClick={() => navigate('/profile')}>
              Update Goal
            </MagneticButton>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <CircularRing
            value={careerReadiness.overall}
            size={130}
            strokeWidth={10}
            label="Career Readiness Score"
            sublabel={careerReadiness.measured === false ? 'Not measured yet' : 'Skills + resume + interviews + DNA'}
            color="#1FA97A"
          />
          <div className="flex-1 w-full space-y-2.5 text-xs">
            {[
              { label: 'Skills Average', val: careerReadiness.skillAverage, color: '#FF5EA8' },
              { label: 'Resume ATS Score', val: careerReadiness.atsScore, color: '#FFCB3D' },
              { label: 'Interview Readiness', val: careerReadiness.interviewScore ?? 0, color: '#FF7B47' },
              { label: 'Career DNA Fit', val: careerReadiness.dnaCompatibility, color: '#1FA97A' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between">
                  <span>{row.label}</span>
                  <span className="font-mono font-semibold">{row.val}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 light:bg-slate-200 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${row.val}%`, backgroundColor: row.color }} />
                </div>
              </div>
            ))}
            {careerReadiness.measured === false && (
              <p className="text-[11px] leading-relaxed text-slate-400">
                Not measured yet. Add skills with levels, upload a resume or take a mock interview — the score is calculated from those, never seeded.
              </p>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Row 2: 3. Skill Gaps, 4. Recommended Skills, 5. Recommended Certifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#FF7B47]" /> Skill Gaps
            </h2>
            {currentCareerGoal.slug && (
              <button onClick={() => navigate(`/skill-gap?career=${currentCareerGoal.slug}`)} className="text-xs text-[#4B2BD6] hover:underline cursor-pointer">
                Analyze →
              </button>
            )}
          </div>
          {skillGaps.length === 0 ? (
            <div className="text-xs text-[#1FA97A] py-4">
              {currentCareerGoal.slug
                ? `All target skills for ${currentCareerGoal.targetRole} are met!`
                : 'Choose a catalog role in your profile to see your skill gaps.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {skillGaps.slice(0, 5).map((g: { name: string; priority: string; currentLevel: number; targetLevel: number; gap: number }) => (
                <div key={g.name} className="surface-sub rounded-xl p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{g.name}</span>
                    <BadgePill tone={g.priority === 'Critical' ? 'pink' : 'amber'}>-{g.gap}% gap</BadgePill>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Current: {g.currentLevel}%</span>
                    <span>Target: {g.targetLevel}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF5EA8]" /> Recommended Skills
            </h2>
            <button onClick={() => navigate('/insights')} className="text-xs text-[#4B2BD6] hover:underline cursor-pointer">
              Market Demand →
            </button>
          </div>
          <div className="space-y-2.5">
            {recommendedSkills.slice(0, 5).map((sk: { name: string; category: string; demandIndex: number; avgSalaryBoostLPA: number; source: string }) => (
              <div key={sk.name} className="surface-sub rounded-xl p-3 text-xs flex items-center justify-between">
                <div>
                  <div className="font-semibold">{sk.name}</div>
                  <div className="text-[11px] text-slate-400">{sk.category} • {sk.source}</div>
                </div>
                <div className="text-right">
                  <BadgePill tone="cyan">{sk.demandIndex} Demand</BadgePill>
                  <div className="text-[10px] text-[#1FA97A] mt-1">+₹{sk.avgSalaryBoostLPA} LPA boost</div>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <Award className="h-4 w-4 text-[#4B2BD6]" /> Recommended Certifications
            </h2>
            <button onClick={() => navigate('/opportunities')} className="text-xs text-[#4B2BD6] hover:underline cursor-pointer">
              All Courses →
            </button>
          </div>
          <div className="space-y-2.5">
            {recommendedCertifications.slice(0, 4).map((c: { _id: string; title: string; provider: string; durationHours: number; costINR: string; url: string }) => (
              <div key={c._id} className="surface-sub rounded-xl p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <BadgePill tone="violet">{c.provider}</BadgePill>
                  <span className="text-[11px] text-[#1FA97A] font-semibold">{c.costINR}</span>
                </div>
                <div className="font-semibold line-clamp-1">{c.title}</div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{c.durationHours} hours</span>
                  <a href={c.url} target="_blank" rel="noreferrer" className="text-[#4B2BD6] hover:underline inline-flex items-center gap-1">
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Row 3: 6. Trending Opportunities & 7. Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#1FA97A]" /> Trending Opportunities (India)
            </h2>
            <button onClick={() => navigate('/opportunities')} className="text-xs text-[#4B2BD6] hover:underline cursor-pointer">
              Opportunity Hub →
            </button>
          </div>
          <div className="space-y-2.5">
            {trendingOpportunities.map((op: { _id: string; type: string; title: string; organization: string; source: string; compensation: string; matchPercent: number }) => (
              <div key={op._id} className="surface-sub rounded-xl p-3.5 text-xs flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <BadgePill tone="violet">{op.type}</BadgePill>
                    <BadgePill tone="slate">{op.source}</BadgePill>
                  </div>
                  <div className="font-semibold truncate">{op.title}</div>
                  <div className="text-slate-400 truncate">{op.organization} • <span className="text-[#1FA97A]">{op.compensation}</span></div>
                </div>
                <BadgePill tone="emerald">{op.matchPercent}% Match</BadgePill>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#E08A00]" /> Upcoming Deadlines
            </h2>
            <button onClick={() => navigate('/opportunities')} className="text-xs text-[#4B2BD6] hover:underline cursor-pointer">
              Track All →
            </button>
          </div>
          <div className="space-y-2.5">
            {upcomingDeadlines.map((dl: { _id: string; title: string; organization: string; type: string; deadline: string; daysLeft: number }) => (
              <div key={dl._id} className="surface-sub rounded-xl p-3.5 text-xs flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{dl.title}</div>
                  <div className="text-slate-400 truncate">{dl.organization} • {dl.type}</div>
                </div>
                <div className="text-right shrink-0">
                  <BadgePill tone={dl.daysLeft <= 30 ? 'amber' : 'cyan'}>
                    {dl.daysLeft >= 0 ? `${dl.daysLeft}d left` : 'Closing'}
                  </BadgePill>
                  <div className="text-[10px] text-slate-400 mt-1 font-mono">{dl.deadline}</div>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Row 4: 8. Resume Strength, 9. Interview Readiness, 10. Weekly Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#4B2BD6]" /> Resume Strength
            </h2>
            <BadgePill tone="emerald">{resumeStrength.auditsCount} Audits</BadgePill>
          </div>

          <div className="flex items-center gap-4">
            <CircularRing value={resumeStrength.atsScore} size={86} strokeWidth={7} color="#FFCB3D" />
            <div className="space-y-1 text-xs">
              <div className="font-display text-base font-bold">{resumeStrength.strengthLabel}</div>
              <div className="text-slate-400 truncate max-w-[170px]">{resumeStrength.fileName}</div>
              <div className="text-[#1FA97A]">{resumeStrength.extractedSkillsCount} skills extracted</div>
            </div>
          </div>

          <div>
            <div className="text-[11px] text-slate-400 mb-1.5">Missing Keywords</div>
            <div className="flex flex-wrap gap-1.5">
              {(resumeStrength.missingKeywords || []).slice(0, 4).map((kw: string) => (
                <BadgePill key={kw} tone="pink">{kw}</BadgePill>
              ))}
            </div>
          </div>

          <MagneticButton size="sm" variant="secondary" onClick={() => navigate('/resume-lab')}>
            Improve in Resume Lab <ArrowRight className="h-3.5 w-3.5" />
          </MagneticButton>
        </GlassCard>

        <GlassCard className="lg:col-span-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <Mic className="h-4 w-4 text-[#FF7B47]" /> Interview Readiness
            </h2>
            <BadgePill tone="violet">{interviewReadiness.sessionsCompleted} Sessions</BadgePill>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="surface-sub rounded-xl p-3">
              <div className="text-slate-400">Average Score</div>
              <div className="font-display text-2xl font-bold text-[#1FA97A] mt-0.5">{interviewReadiness.averageScore}%</div>
            </div>
            <div className="surface-sub rounded-xl p-3">
              <div className="text-slate-400">Latest ({interviewReadiness.latestCategory})</div>
              <div className="font-display text-2xl font-bold text-[#4B2BD6] mt-0.5">{interviewReadiness.latestScore}%</div>
            </div>
          </div>

          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={interviewReadiness.byCategory}>
                <XAxis dataKey="category" stroke={ct.axisStroke} fontSize={11} />
                <YAxis domain={[0, 100]} hide />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Bar dataKey="avgScore" fill="#FF5EA8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <MagneticButton size="sm" variant="secondary" onClick={() => navigate('/interviews')}>
            Practice Mock Interview <ArrowRight className="h-3.5 w-3.5" />
          </MagneticButton>
        </GlassCard>

        <GlassCard className="lg:col-span-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#1FA97A]" /> Weekly Insights
            </h2>
            <BadgePill tone={weeklyInsights.deltaHours >= 0 ? 'emerald' : 'amber'}>
              {weeklyInsights.deltaHours >= 0 ? `+${weeklyInsights.deltaHours}h` : `${weeklyInsights.deltaHours}h`} vs last wk
            </BadgePill>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="surface-sub rounded-xl p-3">
              <div className="text-slate-400">This Week</div>
              <div className="font-display text-xl font-bold text-[#4B2BD6]">{weeklyInsights.thisWeekHours} hrs</div>
              <div className="text-[10px] text-slate-400">{weeklyInsights.thisWeekSessions} study logs</div>
            </div>
            <div className="surface-sub rounded-xl p-3">
              <div className="text-slate-400">Total Logged</div>
              <div className="font-display text-xl font-bold">{weeklyInsights.totalHours} hrs</div>
              <div className="text-[10px] text-slate-400">{weeklyInsights.applicationsTracked} applications</div>
            </div>
          </div>

          <div className="surface-panel rounded-xl p-3 text-xs text-slate-300 leading-relaxed">
            <strong className="text-[#4B2BD6]">Weekly Focus:</strong> {weeklyInsights.focusRecommendation}
          </div>

          <form onSubmit={logSession} className="flex gap-2">
            <input
              value={studyTopic}
              onChange={(e) => setStudyTopic(e.target.value)}
              placeholder="Log study topic..."
              className="field-control flex-1 rounded-xl px-3 py-2 text-xs"
            />
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="12"
              value={studyHours}
              onChange={(e) => setStudyHours(e.target.value)}
              className="field-control w-16 rounded-xl px-2 py-2 text-xs text-center"
            />
            <MagneticButton size="sm" type="submit">
              <Plus className="h-3.5 w-3.5" />
            </MagneticButton>
          </form>
          {logSaved && (
            <div className="text-xs text-[#1FA97A] flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Logged to MongoDB LearningProgress
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};
