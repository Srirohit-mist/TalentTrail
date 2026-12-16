import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, MapPin, Globe2, RefreshCw, IndianRupee, Activity } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, LineChart, Line, Legend,
} from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';

const COLORS = ['#FF5EA8', '#FFCB3D', '#FF7B47', '#1FA97A', '#E08A00', '#5CC8FF'];

interface InsightsData {
  live: boolean;
  stale: boolean;
  fetchedAt: string | null;
  jobspiq: {
    available: boolean;
    stale: boolean;
    fetchedAt: string | null;
    error?: string | null;
    source: { name: string; url: string; license?: string; asOf?: string };
    asOf: string;
    skills: { rank: number; skill: string; activeJobs: number; sharePct: number; pageUrl: string; windowDays: number }[];
    allSkillsCount: number;
    salaryByRoleFamily: { group: string; statedSalaries: number; q1LPA: number; medianLPA: number; q3LPA: number; asOf: string }[];
    salaryByExperience: { group: string; statedSalaries: number; q1LPA: number; medianLPA: number; q3LPA: number; asOf: string }[];
    salaryOverall: { statedSalaries: number; q1LPA: number; medianLPA: number; q3LPA: number; asOf: string; windowDays: number } | null;
    attribution: string;
  };
  worldBank: {
    available: boolean;
    stale: boolean;
    fetchedAt: string | null;
    indicators: { code: string; label: string; unit: string; value: number; year: string; indicatorName: string }[];
    source: { name: string; url: string; license?: string };
    error?: string | null;
  };
  topRoles: {
    slug: string;
    title: string;
    category: string;
    demandScore: number;
    avgSalaryLPA: number;
    salaryRangeINR: string;
    fresherSalaryLPA: string;
    source: string;
    liveDemand: { index: number; matchedSkills: { skill: string; activeJobs: number; sharePct: number }[]; source: string; asOf: string } | null;
    liveSalary: { medianLPA: number; fresherRangeLPA: string; rangeLPA: string; source: string; asOf: string } | null;
  }[];
}

function fmtNumber(n: number) {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  return n.toLocaleString('en-IN');
}

export const InsightsPage: React.FC = () => {
  const ct = useChartTheme();
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['india-insights'],
    queryFn: async () => (await api.get('/careers/insights')).data as InsightsData,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading || !data) {
    return <div className="glass-card h-72 rounded-2xl animate-pulse" />;
  }

  const jq = data.jobspiq;
  const wb = data.worldBank;
  const updated = data.fetchedAt ? new Date(data.fetchedAt).toLocaleString('en-IN') : 'not fetched yet';

  if (!jq.available && !wb.available) {
    return (
      <GlassCard className="space-y-3 p-6">
        <BadgePill tone="pink">Live data unavailable</BadgePill>
        <h1 className="font-display text-2xl font-bold">Live India market data could not load</h1>
        <p className="text-sm text-slate-400">
          The page reads live data from Jobspiq and the World Bank. Both requests failed, so no numbers are shown.
          Check the internet connection and retry.
        </p>
        {jq.error && <p className="text-xs text-[#B4223A]">Jobspiq: {jq.error}</p>}
        {wb.error && <p className="text-xs text-[#B4223A]">World Bank: {wb.error}</p>}
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded-full border-2 border-[#1B1433] bg-[#FFCB3D] px-4 py-2 text-xs font-bold text-[#1B1433] shadow-[3px_3px_0_#1B1433] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Retry live fetch
        </button>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <BadgePill tone="cyan">Live public data sources</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">India Industry &amp; Labour Market Insights</h1>
          <p className="text-sm text-slate-400">
            No stored numbers on this page. Salary and job demand come from Jobspiq. Economy data comes from the World Bank.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded-full border-2 border-[#1B1433] bg-white px-4 py-2 text-xs font-bold text-[#1B1433] shadow-[3px_3px_0_#1B1433] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2 text-[11px]">
        <BadgePill tone="emerald">Last fetched: {updated}</BadgePill>
        {data.stale && <BadgePill tone="pink">Showing last saved snapshot (network fetch failed)</BadgePill>}
        {jq.available && <BadgePill tone="violet">Jobspiq data as of {jq.asOf}</BadgePill>}
        <a
          href={jq.source.url}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-white/20 px-3 py-1 font-semibold text-[#4B2BD6] underline"
        >
          Source: Jobspiq ({jq.source.license || 'CC BY 4.0'})
        </a>
        <a
          href={wb.source.url}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-white/20 px-3 py-1 font-semibold text-[#4B2BD6] underline"
        >
          Source: World Bank Open Data
        </a>
      </div>

      {/* World Bank India indicators */}
      <GlassCard className="space-y-4">
        <h2 className="font-display text-lg font-semibold flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-[#1FA97A]" /> India Economy &amp; Labour Snapshot (World Bank)
        </h2>
        {wb.available ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {wb.indicators.map((ind) => (
              <div key={ind.code} className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                <div className="text-[11px] text-slate-400">{ind.label}</div>
                <div className="font-display text-xl font-bold mt-0.5">
                  {ind.code === 'SP.POP.TOTL' ? fmtNumber(ind.value) : `${ind.value.toLocaleString('en-IN')}${ind.unit === '% of labour force' || ind.unit === '% of age 15+' || ind.unit === '% per year' || ind.unit === '% gross' || ind.unit === '% of population' || ind.unit === '% of GDP' ? '%' : ''}`}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {ind.year} {ind.code !== 'SP.POP.TOTL' ? `• ${ind.unit}` : ''}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            World Bank data could not load right now. {wb.error || ''}
          </p>
        )}
        {wb.stale && wb.available && (
          <p className="text-[11px] text-[#B0246A]">
            Showing the last saved World Bank snapshot from {wb.fetchedAt ? new Date(wb.fetchedAt).toLocaleString('en-IN') : 'an earlier fetch'}.
          </p>
        )}
      </GlassCard>

      {jq.available ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Live skills in demand */}
            <GlassCard className="space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-[#4B2BD6]" /> Top Skills in Demand (Live Job Postings)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={jq.skills.slice(0, 10)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                    <XAxis type="number" stroke={ct.axisStroke} fontSize={11} />
                    <YAxis type="category" dataKey="skill" stroke={ct.axisStroke} fontSize={10} width={150} />
                    <Tooltip contentStyle={ct.tooltipStyle} />
                    <Bar dataKey="activeJobs" name="Active job posts" radius={[0, 6, 6, 0]}>
                      {jq.skills.slice(0, 10).map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-slate-500">
                {jq.skills[0]?.windowDays || 30}-day active job counts across {jq.allSkillsCount} tracked skills. {jq.attribution}
              </p>
            </GlassCard>

            {/* Live salary by role family */}
            <GlassCard className="space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <IndianRupee className="h-5 w-5 text-[#FF5EA8]" /> Employer-Stated Salaries by Role Family (₹ LPA)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={jq.salaryByRoleFamily}>
                    <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                    <XAxis dataKey="group" stroke={ct.axisStroke} fontSize={10} tickFormatter={(v: string) => v.split(/[ (,&]/)[0]} />
                    <YAxis stroke={ct.axisStroke} fontSize={11} unit=" LPA" />
                    <Tooltip contentStyle={ct.tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="q1LPA" name="Lower quartile" fill="#FFCB3D" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="medianLPA" name="Median" fill="#FF5EA8" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="q3LPA" name="Upper quartile" fill="#1FA97A" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-slate-500">
                Based on {jq.salaryOverall?.statedSalaries?.toLocaleString('en-IN') || 0} Indian tech postings that state pay, last {jq.salaryOverall?.windowDays || 90} days.
              </p>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Salary by experience */}
            <GlassCard className="space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Activity className="h-5 w-5 text-[#FF7B47]" /> Salary by Experience (Live ₹ LPA)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={jq.salaryByExperience}>
                    <CartesianGrid strokeDasharray="3 3" stroke={ct.gridStroke} />
                    <XAxis dataKey="group" stroke={ct.axisStroke} fontSize={11} />
                    <YAxis stroke={ct.axisStroke} fontSize={11} unit=" LPA" />
                    <Tooltip contentStyle={ct.tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="q1LPA" name="Lower quartile" stroke="#FFCB3D" strokeWidth={2} />
                    <Line type="monotone" dataKey="medianLPA" name="Median" stroke="#FF5EA8" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="q3LPA" name="Upper quartile" stroke="#1FA97A" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {jq.salaryOverall && (
                <p className="text-xs text-slate-400">
                  All Indian tech roles that state pay: median ₹{jq.salaryOverall.medianLPA} LPA (₹{jq.salaryOverall.q1LPA}–₹{jq.salaryOverall.q3LPA} LPA middle half).
                </p>
              )}
            </GlassCard>

            {/* Live demand and salary per role */}
            <GlassCard className="space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#FF7B47]" /> Live Demand &amp; Pay by Role
              </h2>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {data.topRoles.map((r) => (
                  <div key={r.slug} className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{r.title}</span>
                      <BadgePill tone="cyan">{r.demandScore}/100 demand</BadgePill>
                    </div>
                    <div className="text-[#1FA97A] font-semibold">
                      Median ₹{r.avgSalaryLPA} LPA • {r.salaryRangeINR} • Fresher: {r.fresherSalaryLPA}
                    </div>
                    {r.liveDemand && (
                      <p className="text-slate-400">
                        Matched skills: {r.liveDemand.matchedSkills.map((m) => `${m.skill} (${m.activeJobs.toLocaleString('en-IN')} jobs)`).join(', ')}
                      </p>
                    )}
                    <div className="text-[10px] text-slate-500">Source: {r.source}</div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </>
      ) : (
        <GlassCard className="space-y-2">
          <h2 className="font-display text-lg font-semibold">Jobspiq live feed could not load</h2>
          <p className="text-sm text-slate-400">{jq.error || 'The request failed.'} Retry with the Refresh button above.</p>
        </GlassCard>
      )}
    </div>
  );
};
