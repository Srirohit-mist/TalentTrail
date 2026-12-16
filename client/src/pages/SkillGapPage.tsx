import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, AlertCircle, Layers, Calendar, Sparkles } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { Career } from '@/types';
import { useAppStore } from '@/store/useAppStore';

export const SkillGapPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedSlug, setSelectedSlug] = useState(searchParams.get('career') || 'ai-engineer');
  const [tab, setTab] = useState<'weekly' | 'monthly' | 'sixMonth' | 'oneYear'>('weekly');
  const { user, setUser } = useAppStore();
  const queryClient = useQueryClient();

  const { data: careersData } = useQuery({
    queryKey: ['all-careers'],
    queryFn: async () => (await api.get('/careers')).data as { careers: Career[] },
  });

  const { data: gapData, isLoading } = useQuery({
    queryKey: ['skill-gap', selectedSlug],
    queryFn: async () => (await api.get(`/careers/skill-gap/${selectedSlug}`)).data,
  });

  const roadmapProgress = user?.roadmapProgress || {};

  const toggleMilestone = async (id: string, topic: string) => {
    if (!user) return;
    const nextVal = !roadmapProgress[id];
    const { data } = await api.post('/careers/roadmap/toggle', { milestoneId: id, completed: nextVal, topic });
    setUser({ ...user, roadmapProgress: data.roadmapProgress });
    queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="pink">Skill Gap Analysis</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">Current vs Required Skills & Learning Plan</h1>
          <p className="text-sm text-slate-400">
            Identify missing & priority skills and execute Weekly, Monthly, 6-Month & 1-Year Plans saved to MongoDB.
          </p>
        </div>

        <select
          value={selectedSlug}
          onChange={(e) => {
            setSelectedSlug(e.target.value);
            setSearchParams({ career: e.target.value });
          }}
          className="select-control rounded-xl px-4 py-2.5 text-sm"
        >
          {(careersData?.careers || []).map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
        </select>
      </div>

      {isLoading || !gapData ? (
        <div className="glass-card h-64 rounded-2xl animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <GlassCard>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1FA97A] mb-3">
                <CheckCircle2 className="h-4 w-4" /> Current Skills ({gapData.currentSkills.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {gapData.currentSkills.length ? (
                  gapData.currentSkills.map((s: { name: string }) => <BadgePill key={s.name} tone="emerald">{s.name}</BadgePill>)
                ) : (
                  <span className="text-xs text-slate-400">Add matching skills in Profile.</span>
                )}
              </div>
            </GlassCard>

            <GlassCard>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#4B2BD6] mb-3">
                <Layers className="h-4 w-4" /> Required Skills ({gapData.requiredSkills.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {gapData.requiredSkills.map((s: { name: string; priority: string }) => (
                  <BadgePill key={s.name} tone="cyan">{s.name} • {s.priority}</BadgePill>
                ))}
              </div>
            </GlassCard>

            <GlassCard>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FF7B47] mb-3">
                <AlertCircle className="h-4 w-4" /> Missing Priority Skills ({gapData.prioritySkills.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {gapData.prioritySkills.length ? (
                  gapData.prioritySkills.map((s: { name: string; priority: string }) => (
                    <BadgePill key={s.name} tone="pink">{s.name} ({s.priority})</BadgePill>
                  ))
                ) : (
                  <BadgePill tone="emerald">All required skills covered!</BadgePill>
                )}
              </div>
            </GlassCard>
          </div>

          {/* Suggested Learning Path */}
          {gapData.suggestedLearningPath?.length > 0 && (
            <GlassCard className="space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#FF5EA8]" /> Suggested Learning Path
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {gapData.suggestedLearningPath.map((step: { step: number; skill: string; priority: string; recommendedAction: string }) => (
                  <div key={step.step} className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#4B2BD6]">Step {step.step}: {step.skill}</span>
                      <BadgePill tone="violet">{step.priority}</BadgePill>
                    </div>
                    <p className="text-slate-300">{step.recommendedAction}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Roadmaps Tabs: Weekly, Monthly, 6 Month Plan, 1 Year Plan */}
          <GlassCard className="p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold">{gapData.career.title} Execution Plans</h2>
                <p className="text-xs text-slate-400 mt-0.5">{gapData.roadmap?.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 rounded-xl bg-white/5 p-1 text-xs">
                {[
                  { id: 'weekly', label: 'Weekly Roadmap' },
                  { id: 'monthly', label: 'Monthly Roadmap' },
                  { id: 'sixMonth', label: '6 Month Plan' },
                  { id: 'oneYear', label: '1 Year Plan' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id as 'weekly' | 'monthly' | 'sixMonth' | 'oneYear')}
                    className={`rounded-lg px-3.5 py-2 font-medium transition cursor-pointer ${
                      tab === t.id ? 'bg-gradient-to-r from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]' : 'text-slate-400 hover:text-[#1B1433]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {tab === 'weekly' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(gapData.roadmap?.weeklyPlan || []).map((w: { week: string; title: string; focus: string; tasks: string[] }) => {
                  const mId = `${selectedSlug}-${w.week}`;
                  const done = Boolean(roadmapProgress[mId]);
                  return (
                    <div
                      key={w.week}
                      onClick={() => toggleMilestone(mId, w.title)}
                      className={`rounded-2xl border p-4 transition cursor-pointer ${
                        done ? 'border-[#1FA97A]/50 bg-[#1FA97A]/10' : 'border-white/10 bg-white/5 hover:border-[#FF5EA8]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <BadgePill tone={done ? 'emerald' : 'violet'}>{w.week}</BadgePill>
                        <span className="text-xs text-[#4B2BD6]">{done ? '✓ Completed' : 'Mark Completed'}</span>
                      </div>
                      <h3 className="font-semibold text-sm">{w.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{w.focus}</p>
                      <ul className="mt-3 space-y-1 text-xs text-slate-300">
                        {w.tasks.map((task, idx) => <li key={idx}>• {task}</li>)}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'monthly' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(gapData.roadmap?.monthlyPlan || []).map((m: { month: string; title: string; outcome: string; tasks: string[] }) => {
                  const mId = `${selectedSlug}-${m.month}`;
                  const done = Boolean(roadmapProgress[mId]);
                  return (
                    <div
                      key={m.month}
                      onClick={() => toggleMilestone(mId, m.title)}
                      className={`rounded-2xl border p-4 space-y-2 transition cursor-pointer ${
                        done ? 'border-[#1FA97A]/50 bg-[#1FA97A]/10' : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <BadgePill tone={done ? 'emerald' : 'cyan'}><Calendar className="h-3 w-3" /> {m.month}</BadgePill>
                        <span className="text-[11px] text-[#4B2BD6]">{done ? '✓ Done' : 'Mark Done'}</span>
                      </div>
                      <h3 className="font-semibold text-base">{m.title}</h3>
                      <p className="text-xs text-[#1FA97A]">Outcome: {m.outcome}</p>
                      <ul className="space-y-1 text-xs text-slate-300 pt-1">
                        {m.tasks.map((task, idx) => <li key={idx}>• {task}</li>)}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'sixMonth' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(gapData.roadmap?.sixMonthPlan || []).map((p: { phase: string; milestone: string; skills: string[]; deliverable: string }) => {
                  const mId = `${selectedSlug}-6m-${p.phase}`;
                  const done = Boolean(roadmapProgress[mId]);
                  return (
                    <div
                      key={p.phase}
                      onClick={() => toggleMilestone(mId, p.milestone)}
                      className={`rounded-2xl border p-4 space-y-2 transition cursor-pointer ${
                        done ? 'border-[#1FA97A]/50 bg-[#1FA97A]/10' : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <BadgePill tone={done ? 'emerald' : 'violet'}>{p.phase}</BadgePill>
                        <span className="text-[11px] text-[#4B2BD6]">{done ? '✓ Done' : 'Mark Done'}</span>
                      </div>
                      <h3 className="font-semibold text-sm">{p.milestone}</h3>
                      <div className="flex flex-wrap gap-1">{p.skills.map((s) => <BadgePill key={s} tone="slate">{s}</BadgePill>)}</div>
                      <p className="text-xs text-slate-400">Deliverable: {p.deliverable}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'oneYear' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(gapData.roadmap?.oneYearPlan || []).map((q: { quarter: string; title: string; objective: string; outcome: string }) => {
                  const mId = `${selectedSlug}-1y-${q.quarter}`;
                  const done = Boolean(roadmapProgress[mId]);
                  return (
                    <div
                      key={q.quarter}
                      onClick={() => toggleMilestone(mId, q.title)}
                      className={`rounded-2xl border p-4 space-y-2 transition cursor-pointer ${
                        done ? 'border-[#1FA97A]/50 bg-[#1FA97A]/10' : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <BadgePill tone={done ? 'emerald' : 'pink'}>{q.quarter}</BadgePill>
                        <span className="text-[11px] text-[#4B2BD6]">{done ? '✓ Done' : 'Mark Done'}</span>
                      </div>
                      <h3 className="font-semibold text-sm">{q.title}</h3>
                      <p className="text-xs text-slate-300">{q.objective}</p>
                      <p className="text-[11px] text-[#1FA97A]">Outcome: {q.outcome}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </>
      )}
    </div>
  );
};
