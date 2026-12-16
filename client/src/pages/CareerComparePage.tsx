import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Scale, MapPin, TrendingUp, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, Legend, Tooltip
} from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';
import { Career } from '@/types';

export const CareerComparePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const ct = useChartTheme();

  const [slugA, setSlugA] = useState(searchParams.get('a') || 'ai-engineer');
  const [slugB, setSlugB] = useState(searchParams.get('b') || 'data-scientist');

  const { data: careersData } = useQuery({
    queryKey: ['all-careers-compare'],
    queryFn: async () => (await api.get('/careers')).data as { careers: Career[] },
  });

  const { data: compareData, isLoading } = useQuery({
    queryKey: ['career-compare', slugA, slugB],
    queryFn: async () =>
      (await api.get(`/careers/compare?a=${slugA}&b=${slugB}`)).data as { careerA: Career; careerB: Career },
  });

  const a = compareData?.careerA;
  const b = compareData?.careerB;
  const parseGrowth = (g?: string) => Math.min(100, (parseInt((g || '20').replace(/\D/g, ''), 10) || 20) * 2.2);

  return (
    <div className="space-y-6">
      <div>
        <BadgePill tone="cyan"><Scale className="h-3.5 w-3.5" /> Role Comparison Matrix</BadgePill>
        <h1 className="font-display text-3xl font-bold mt-1">Compare Indian Career Paths Side-by-Side</h1>
        <p className="text-sm text-slate-400">
          Evaluate ₹ LPA compensation, fresher vs experienced pay, market demand, Indian hubs, and required skills.
        </p>
      </div>

      <GlassCard className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
        <select
          value={slugA}
          onChange={(e) => setSlugA(e.target.value)}
          className="select-control md:col-span-5 rounded-xl px-4 py-3 text-sm font-semibold"
        >
          {(careersData?.careers || []).map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
        </select>

        <div className="md:col-span-1 flex justify-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]">
            <Scale className="h-5 w-5" />
          </div>
        </div>

        <select
          value={slugB}
          onChange={(e) => setSlugB(e.target.value)}
          className="select-control md:col-span-5 rounded-xl px-4 py-3 text-sm font-semibold"
        >
          {(careersData?.careers || []).map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
        </select>
      </GlassCard>

      {isLoading || !a || !b ? (
        <div className="glass-card h-64 rounded-2xl animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              { c: a, tone: 'violet' as const, accent: '#B0246A' },
              { c: b, tone: 'cyan' as const, accent: '#4B2BD6' },
            ].map(({ c, tone, accent }) => (
              <GlassCard key={c.slug} className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <BadgePill tone={tone}>{c.category}</BadgePill>
                    <h2 className="font-display text-2xl font-bold mt-2" style={{ color: ct.isLight ? undefined : accent }}>
                      {c.title}
                    </h2>
                  </div>
                  <BadgePill tone="emerald">{c.demandScore}/100 Demand</BadgePill>
                </div>

                <p className="text-xs sm:text-sm text-slate-300">{c.overview}</p>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="surface-sub rounded-xl p-3">
                    <div className="text-slate-400">Average Indian CTC</div>
                    <div className="font-bold text-base text-[#1FA97A]">₹{c.avgSalaryLPA} LPA</div>
                    <div className="text-[11px] text-slate-400">Range: {c.salaryRangeINR}</div>
                  </div>
                  <div className="surface-sub rounded-xl p-3">
                    <div className="text-slate-400">Fresher / Senior</div>
                    <div className="font-semibold mt-0.5">{c.fresherSalaryLPA}</div>
                    <div className="text-[11px] text-[#4B2BD6]">Senior: {c.experiencedSalaryLPA}</div>
                  </div>
                  <div className="surface-sub rounded-xl p-3">
                    <div className="text-slate-400 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> YoY Growth</div>
                    <div className="font-semibold text-[#FF7B47] mt-0.5">{c.growthRate}</div>
                  </div>
                  <div className="surface-sub rounded-xl p-3">
                    <div className="text-slate-400 flex items-center gap-1"><MapPin className="h-3 w-3" /> Top Indian Hubs</div>
                    <div className="font-semibold mt-0.5 truncate">{c.topCitiesIndia.join(', ')}</div>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">Required Skills</div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.requiredSkills.map((sk) => (
                      <BadgePill key={sk.name} tone={tone}>{sk.name} ({sk.priority})</BadgePill>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex gap-2">
                  <MagneticButton size="sm" onClick={() => navigate(`/skill-gap?career=${c.slug}`)}>
                    Skill Gap & Roadmap <ArrowRight className="h-3.5 w-3.5" />
                  </MagneticButton>
                </div>
              </GlassCard>
            ))}
          </div>

          <GlassCard>
            <h2 className="font-display text-lg font-semibold mb-3">Multi-Axis Role Comparison Radar</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  data={[
                    { axis: 'Avg Salary', A: Math.min(100, Math.round(a.avgSalaryLPA * 5)), B: Math.min(100, Math.round(b.avgSalaryLPA * 5)) },
                    { axis: 'Market Demand', A: a.demandScore, B: b.demandScore },
                    { axis: 'Growth Rate', A: Math.round(parseGrowth(a.growthRate)), B: Math.round(parseGrowth(b.growthRate)) },
                    { axis: 'Skill Breadth', A: Math.min(100, a.requiredSkills.length * 15), B: Math.min(100, b.requiredSkills.length * 15) },
                    { axis: 'Hub Coverage', A: Math.min(100, a.topCitiesIndia.length * 22), B: Math.min(100, b.topCitiesIndia.length * 22) },
                  ]}
                >
                  <PolarGrid stroke={ct.gridStroke} />
                  <PolarAngleAxis dataKey="axis" tick={{ fill: ct.tickFill, fontSize: 12 }} />
                  <Radar name={a.title} dataKey="A" stroke="#FF5EA8" fill="#FF5EA8" fillOpacity={0.38} />
                  <Radar name={b.title} dataKey="B" stroke="#FFCB3D" fill="#FFCB3D" fillOpacity={0.32} />
                  <Legend />
                  <Tooltip contentStyle={ct.tooltipStyle} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
};
