import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Cpu, Sparkles, ArrowUpRight, CheckCircle2, Layers } from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';

const WHATIF_SKILLS = ['PyTorch', 'System Design', 'Kubernetes', 'LLMs & Generative AI', 'AWS', 'TypeScript', 'Docker', 'SQL Optimization'];

interface TwinSimulation {
  twinIdentity: string;
  archetype: string;
  dataBasis?: { hasMeasuredReadiness: boolean; skillsMeasured: number; resumeAudited: boolean; mockInterviews: number; salaryBasis: string | null };
  currentState: { readiness: number; jobMatch: number; estCTC_LPA: number | null; skillCount: number };
  futureState: { horizonMonths: number; readiness: number; jobMatch: number; estCTC_LPA: number | null; skillCount: number };
  radarComparison: { axis: string; current: number; future: number }[];
  timelineProjection: { month: string; readiness: number; projectedCTC: number | null }[];
  recommendations: { twinSummary: string; highestLeverageAction: string };
}

export const CareerTwinPage: React.FC = () => {
  const ct = useChartTheme();
  const [extraSkills, setExtraSkills] = useState<string[]>(['LLMs & Generative AI', 'System Design']);
  const [addedCerts, setAddedCerts] = useState(1);
  const [atsBoost, setAtsBoost] = useState(8);
  const [interviewCount, setInterviewCount] = useState(2);
  const [targetMonths, setTargetMonths] = useState(6);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['career-twin', extraSkills, addedCerts, atsBoost, interviewCount, targetMonths],
    queryFn: async () =>
      (
        await api.post(
          '/ai/career-twin',
          { extraSkills, addedCerts, atsBoost, interviewCount, targetMonths },
          { timeout: 60000 }
        )
      ).data as TwinSimulation,
  });

  const toggleSkill = (sk: string) => {
    setExtraSkills((prev) => (prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]));
  };

  if (isLoading && !data) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card h-64 rounded-2xl animate-pulse" />
        <div className="glass-card h-64 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="violet">Predictive Digital Career Twin</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1 flex items-center gap-2.5">
            <Cpu className="h-7 w-7 text-[#FF5EA8]" /> AI Career Twin Profile
          </h1>
          <p className="text-sm text-slate-400">
            Simulate how acquiring specific Indian high-demand skills, NPTEL certs, and mock rounds elevates your readiness & ₹ LPA trajectory.
          </p>
        </div>
        <MagneticButton onClick={() => refetch()} disabled={isFetching}>
          <Sparkles className="h-4 w-4" /> {isFetching ? 'Simulating...' : 'Recalculate Twin'}
        </MagneticButton>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassCard className="space-y-1">
              <div className="text-xs text-slate-400">Twin Archetype</div>
              <div className="font-display text-lg font-bold aurora-gradient-text">{data.archetype}</div>
              <div className="text-[11px] text-slate-400 truncate">{data.twinIdentity}</div>
            </GlassCard>
            <GlassCard className="space-y-1">
              <div className="text-xs text-slate-400">Readiness Uplift</div>
              <div className="font-display text-2xl font-bold flex items-center gap-2">
                <span>{data.currentState.readiness}%</span>
                <ArrowUpRight className="h-5 w-5 text-[#1FA97A]" />
                <span className="text-[#1FA97A]">{data.futureState.readiness}%</span>
              </div>
              <div className="text-[11px] text-[#4B2BD6]">In +{data.futureState.horizonMonths} months simulation</div>
              {data.dataBasis && !data.dataBasis.hasMeasuredReadiness && (
                <div className="text-[11px] text-[#B4223A]">No measured baseline yet — add skills, a resume audit or a mock interview for a real starting score.</div>
              )}
            </GlassCard>
            <GlassCard className="space-y-1">
              <div className="text-xs text-slate-400">Job Match Percentage</div>
              <div className="font-display text-2xl font-bold flex items-center gap-2">
                <span>{data.currentState.jobMatch}%</span>
                <ArrowUpRight className="h-5 w-5 text-[#4B2BD6]" />
                <span className="text-[#4B2BD6]">{data.futureState.jobMatch}%</span>
              </div>
              <div className="text-[11px] text-slate-400">Readiness-based simulation, not a prediction</div>
            </GlassCard>
            <GlassCard className="space-y-1">
              <div className="text-xs text-slate-400">Projected Target Band</div>
              <div className="font-display text-2xl font-bold flex items-center gap-2">
                <span>{data.currentState.estCTC_LPA !== null ? `₹${data.currentState.estCTC_LPA}` : 'Not set'}</span>
                <ArrowUpRight className="h-5 w-5 text-[#FF7B47]" />
                <span className="text-[#1FA97A]">{data.futureState.estCTC_LPA !== null ? `₹${data.futureState.estCTC_LPA} LPA` : '—'}</span>
              </div>
              <div className="text-[11px] text-slate-400">
                {data.dataBasis?.salaryBasis ? `Based on ${data.dataBasis.salaryBasis}` : 'Set a target salary to see a rupee figure'}
              </div>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <GlassCard className="lg:col-span-5 space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#4B2BD6]" /> What-If Simulation Controls
                </h2>
                <p className="text-xs text-slate-400 mt-1">Toggle skills and prep levers to see instant Digital Twin impact.</p>
              </div>

              <div>
                <div className="text-xs font-semibold mb-2">Simulate Adding Skills</div>
                <div className="flex flex-wrap gap-2">
                  {WHATIF_SKILLS.map((sk) => {
                    const active = extraSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        onClick={() => toggleSkill(sk)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#E08A00] to-[#FF5EA8] text-[#1B1433] shadow'
                            : 'surface-sub text-slate-300 hover:border-[#6C47FF]/50'
                        }`}
                      >
                        {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>NPTEL / Industry Certifications</span>
                    <span className="font-semibold text-[#4B2BD6]">+{addedCerts}</span>
                  </div>
                  <input type="range" min={0} max={4} value={addedCerts} onChange={(e) => setAddedCerts(Number(e.target.value))} className="w-full accent-[#FF5EA8]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>ATS Resume Optimization Gain</span>
                    <span className="font-semibold text-[#1FA97A]">+{atsBoost} pts</span>
                  </div>
                  <input type="range" min={0} max={20} step={2} value={atsBoost} onChange={(e) => setAtsBoost(Number(e.target.value))} className="w-full accent-[#FFCB3D]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Mock Interview Rounds Completed</span>
                    <span className="font-semibold text-[#FF7B47]">+{interviewCount}</span>
                  </div>
                  <input type="range" min={0} max={6} value={interviewCount} onChange={(e) => setInterviewCount(Number(e.target.value))} className="w-full accent-[#FF7B47]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Simulation Horizon</span>
                    <span className="font-semibold">{targetMonths} Months</span>
                  </div>
                  <input type="range" min={3} max={12} step={3} value={targetMonths} onChange={(e) => setTargetMonths(Number(e.target.value))} className="w-full accent-[#E08A00]" />
                </div>
              </div>

              <div className="rounded-xl border border-[#FF5EA8]/30 bg-[#FF5EA8]/10 p-3.5 space-y-1.5 text-xs">
                <div className="font-semibold text-[#B0246A]">AI Highest-Leverage Action</div>
                <p className="text-slate-200 light:text-slate-700 leading-relaxed">{data.recommendations.highestLeverageAction}</p>
              </div>
            </GlassCard>

            <div className="lg:col-span-7 space-y-5">
              <GlassCard>
                <h3 className="font-display text-lg font-semibold mb-1">Current vs Simulated Future Twin (6-Axis DNA)</h3>
                <p className="text-xs text-slate-400 mb-3">{data.recommendations.twinSummary}</p>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={data.radarComparison}>
                      <PolarGrid stroke={ct.gridStroke} />
                      <PolarAngleAxis dataKey="axis" tick={{ fill: ct.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={ct.tooltipStyle} />
                      <Legend />
                      <Radar name="Current Twin" dataKey="current" stroke="#FF5EA8" fill="#FF5EA8" fillOpacity={0.35} />
                      <Radar name={`Future Twin (+${targetMonths}M)`} dataKey="future" stroke="#FFCB3D" fill="#FFCB3D" fillOpacity={0.35} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              <GlassCard>
                <h3 className="font-display text-lg font-semibold mb-3">12-Month Readiness & ₹ LPA Growth Curve</h3>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.timelineProjection}>
                      <defs>
                        <linearGradient id="twinGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#E08A00" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#FFCB3D" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" stroke={ct.axisStroke} tick={{ fill: ct.tickFill, fontSize: 11 }} />
                      <YAxis stroke={ct.axisStroke} tick={{ fill: ct.tickFill, fontSize: 11 }} />
                      <Tooltip contentStyle={ct.tooltipStyle} />
                      <Legend />
                      <Area type="monotone" dataKey="readiness" name="Readiness (%)" stroke="#FFCB3D" fill="url(#twinGrad)" strokeWidth={2} />
                      <Area type="monotone" dataKey="projectedCTC" name="Projected ₹ LPA" stroke="#FF7B47" fillOpacity={0} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
