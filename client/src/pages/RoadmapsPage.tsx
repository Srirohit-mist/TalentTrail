import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Route, ArrowRight, CheckCircle2 } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { RoadmapDoc } from '@/types';

export const RoadmapsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedSlug, setSelectedSlug] = useState(searchParams.get('role') || 'ai-engineer');

  const { data, isLoading } = useQuery({
    queryKey: ['all-roadmaps-10'],
    queryFn: async () => (await api.get('/careers/roadmaps')).data as { roadmaps: RoadmapDoc[] },
  });

  const roadmaps = data?.roadmaps || [];
  const active = roadmaps.find((r) => r.careerSlug === selectedSlug) || roadmaps[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="violet">AICTE / NSDC / NPTEL Curriculum</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">10 Structured Career Roadmaps for India</h1>
          <p className="text-sm text-slate-400">Select any of the 10 specialized engineering, data, cloud, security, and product tracks.</p>
        </div>
        {active && (
          <MagneticButton size="sm" onClick={() => navigate(`/skill-gap?career=${active.careerSlug}`)}>
            Analyze My Skill Gap <ArrowRight className="h-4 w-4" />
          </MagneticButton>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {roadmaps.map((rm) => (
          <button
            key={rm.careerSlug}
            onClick={() => setSelectedSlug(rm.careerSlug)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
              active?.careerSlug === rm.careerSlug
                ? 'bg-gradient-to-r from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]'
                : 'surface-sub text-slate-300 light:text-slate-700 hover:bg-white/10 light:hover:bg-slate-200/70'
            }`}
          >
            {rm.careerTitle}
          </button>
        ))}
      </div>

      {isLoading || !active ? (
        <div className="glass-card h-72 rounded-2xl animate-pulse" />
      ) : (
        <div className="space-y-6">
          <GlassCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                <Route className="h-6 w-6 text-[#4B2BD6]" /> {active.careerTitle}
              </h2>
              <BadgePill tone="cyan">{active.source}</BadgePill>
            </div>
            <p className="text-sm text-slate-300">{active.summary}</p>
          </GlassCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GlassCard className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#B0246A]">Weekly Execution Sprint</h3>
              {active.weeklyPlan.map((w) => (
                <div key={w.week} className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{w.week}: {w.title}</span>
                    <span className="text-[#4B2BD6]">{w.focus}</span>
                  </div>
                  {w.tasks.map((t, i) => <div key={i} className="text-slate-400">• {t}</div>)}
                </div>
              ))}
            </GlassCard>

            <GlassCard className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#4B2BD6]">6-Month & 1-Year Milestones</h3>
              {active.sixMonthPlan.map((p) => (
                <div key={p.phase} className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <BadgePill tone="violet">{p.phase}</BadgePill>
                    <span className="font-semibold">{p.milestone}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">{p.skills.map((s) => <BadgePill key={s} tone="slate">{s}</BadgePill>)}</div>
                  <div className="text-[#1FA97A] flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> {p.deliverable}</div>
                </div>
              ))}
              {active.oneYearPlan.map((q) => (
                <div key={q.quarter} className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs">
                  <span className="font-semibold text-[#B0246A]">{q.quarter} — {q.title}:</span>{' '}
                  <span className="text-slate-300">{String(q.objective)} ({q.outcome})</span>
                </div>
              ))}
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
};
