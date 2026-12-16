import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, MapPin, ArrowRight, Map, Route, Scale, Orbit } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';
import { Career } from '@/types';

const FORECAST_COLORS = ['#FFCB3D', '#FF5EA8', '#E08A00', '#FF7B47', '#1FA97A', '#E08A00'];

export const CareersPage: React.FC = () => {
  const navigate = useNavigate();
  const ct = useChartTheme();

  const { data, isLoading } = useQuery({
    queryKey: ['india-careers-recommendations'],
    queryFn: async () => (await api.get('/careers/recommendations')).data as { recommendations: Career[] },
  });

  const { data: forecast } = useQuery({
    queryKey: ['career-demand-forecast'],
    queryFn: async () =>
      (await api.get('/careers/demand-forecast')).data as {
        careers: { title: string; outlook2030: number }[];
        trajectories: Record<string, string | number>[];
      },
  });

  const careers = data?.recommendations || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="cyan">India Career Recommendation & Demand Engine</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">Recommended Careers in India</h1>
          <p className="text-sm text-slate-400">
            Matched to your skills and resume with Job Match %, Average Indian Salary (₹ LPA), Demand Prediction, and Scope.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <MagneticButton variant="outline" size="sm" onClick={() => navigate('/galaxy')}>
            <Orbit className="h-4 w-4 text-[#4B2BD6]" /> 3D Career Galaxy
          </MagneticButton>
          <MagneticButton variant="outline" size="sm" onClick={() => navigate('/compare')}>
            <Scale className="h-4 w-4" /> Compare Roles
          </MagneticButton>
          <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/roadmaps')}>
            <Route className="h-4 w-4 text-[#4B2BD6]" /> View All 10 Roadmaps
          </MagneticButton>
        </div>
      </div>

      {forecast?.trajectories && forecast.trajectories.length > 0 && (
        <GlassCard className="space-y-3 border-[#E08A00]/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">2026–2030 India Career Demand Prediction</h2>
              <p className="text-xs text-slate-400">Projected hiring demand index across top Indian tech roles. Base demand uses live Jobspiq job counts, then AI exposure lowers it.</p>
            </div>
            <BadgePill tone="emerald">5-Year Forecast</BadgePill>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecast.trajectories}>
                <XAxis dataKey="year" stroke={ct.axisStroke} fontSize={11} />
                <YAxis domain={[65, 100]} stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {forecast.careers.map((fc, idx) => (
                  <Line
                    key={fc.title}
                    type="monotone"
                    dataKey={fc.title}
                    stroke={FORECAST_COLORS[idx % FORECAST_COLORS.length]}
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="glass-card h-56 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {careers.map((career, idx) => (
            <GlassCard key={career.slug} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#4B2BD6]">#{idx + 1}</span>
                      <BadgePill tone="violet">{career.category}</BadgePill>
                      <BadgePill tone="slate">{career.source}</BadgePill>
                    </div>
                    <h2 className="font-display text-xl font-bold mt-2">{career.title}</h2>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-bold text-[#1FA97A]">{career.matchPercent}%</div>
                    <div className="text-[11px] text-slate-400">Match</div>
                  </div>
                </div>

                <p className="mt-2.5 text-xs sm:text-sm text-slate-300 light:text-slate-600">{career.overview}</p>

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-white/5 p-2.5 border border-white/10">
                    <span className="text-slate-400">Indian Salary Range</span>
                    <div className="font-semibold text-[#1FA97A] mt-0.5">{career.salaryRangeINR}</div>
                    <div className="text-[10px] text-slate-400">Fresher: {career.fresherSalaryLPA}</div>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2.5 border border-white/10">
                    <span className="text-slate-400">Market Demand</span>
                    <div className="font-semibold text-[#4B2BD6] mt-0.5">{career.demandScore}/100</div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1"><TrendingUp className="h-3 w-3 text-[#FF7B47]" /> {career.growthRate}</div>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2.5 border border-white/10 col-span-2 sm:col-span-1">
                    <span className="text-slate-400 flex items-center gap-1"><MapPin className="h-3 w-3" /> Top Hubs</span>
                    <div className="font-semibold mt-0.5 truncate">{career.topCitiesIndia.slice(0, 3).join(', ')}</div>
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-black/25 border border-white/10 p-3 text-xs text-slate-300">
                  <strong className="text-[#B0246A]">Future Scope in India:</strong> {career.futureScope}
                </div>

                <div className="mt-3">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">Required Skills</div>
                  <div className="flex flex-wrap gap-1.5">
                    {career.requiredSkills.map((sk) => {
                      const hasIt = career.matchedSkills?.includes(sk.name);
                      return (
                        <BadgePill key={sk.name} tone={hasIt ? 'emerald' : 'slate'}>
                          {hasIt ? '✓ ' : ''}{sk.name}
                        </BadgePill>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap gap-2">
                <MagneticButton size="sm" onClick={() => navigate(`/skill-gap?career=${career.slug}`)}>
                  <Map className="h-3.5 w-3.5" /> Skill Gap & Plan
                </MagneticButton>
                <MagneticButton size="sm" variant="ghost" onClick={() => navigate(`/roadmaps?role=${career.slug}`)}>
                  Full Roadmap <ArrowRight className="h-3.5 w-3.5" />
                </MagneticButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
};
