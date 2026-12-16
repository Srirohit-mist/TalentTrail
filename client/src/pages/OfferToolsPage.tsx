import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IndianRupee, Mail, Copy, CheckCircle2, Sparkles, ExternalLink, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LineChart, Line, Legend } from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill, InputField } from '@/components/ui/Primitives';
import { useAppStore } from '@/store/useAppStore';
import { api, extractErrorMessage } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';
import { formatINR } from '@/lib/utils';

interface SalaryExplorerData {
  live: boolean;
  stale?: boolean;
  fetchedAt?: string;
  error?: string;
  query?: { role: string; experience: string };
  bands?: { p25: number; p50: number; p75: number; p90: number };
  monthlyInHandMedianINR?: number;
  roleFamily?: string;
  experienceBands?: { band: string; medianLPA: number; q1LPA: number; q3LPA: number; statedSalaries: number }[];
  experienceProgression?: { band: string; medianLPA: number; p75LPA: number; statedSalaries: number }[];
  skillPremiums?: { skill: string; medianLPA: number; q3LPA: number; statedSalaries: number; boostLPA: number; relevantToRole: boolean }[];
  overall?: { medianLPA: number; q1LPA: number; q3LPA: number; statedSalaries: number } | null;
  source?: { name: string; url: string; license?: string; asOf?: string; description?: string };
  note?: string;
}

export const OfferToolsPage: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const ct = useChartTheme();
  const [tab, setTab] = useState<'explorer' | 'salary' | 'cover'>('explorer');

  // Roles come from the live career list in MongoDB (no hardcoded role list).
  const { data: careersData } = useQuery({
    queryKey: ['live-career-roles'],
    queryFn: async () => (await api.get('/careers', { params: { limit: 50 } })).data as { careers: { title: string; slug: string }[] },
    staleTime: 5 * 60 * 1000,
  });
  const roles = careersData?.careers || [];

  const [expRole, setExpRole] = useState(user?.preferences?.targetRole || 'AI Engineer');
  const [expBand, setExpBand] = useState(''); // empty = all experience

  useEffect(() => {
    if (roles.length && !roles.some((r) => r.title === expRole)) {
      const match = roles.find((r) => r.title.toLowerCase().includes(expRole.toLowerCase()));
      if (match) setExpRole(match.title);
    }
  }, [roles, expRole]);

  const {
    data: explorerData,
    isLoading: explorerLoading,
    error: explorerError,
    refetch: refetchExplorer,
    isFetching: explorerFetching,
  } = useQuery({
    queryKey: ['salary-explorer', expRole, expBand],
    queryFn: async () =>
      (
        await api.get('/ai/salary-explorer', {
          params: { role: expRole, experience: expBand },
        })
      ).data as SalaryExplorerData,
    staleTime: 5 * 60 * 1000,
  });

  const experienceOptions = explorerData?.experienceBands || [];

  // Offer benchmark state
  const [role, setRole] = useState(user?.preferences?.targetRole || 'AI Engineer');
  const [offeredLPA, setOfferedLPA] = useState('10');
  const [city, setCity] = useState(user?.city || 'Bengaluru');
  const [benchExp, setBenchExp] = useState('');
  const [salaryData, setSalaryData] = useState<{
    percentiles: { label: string; lpa: number }[];
    targetLPA: number;
    estMonthlyInHandINR: number;
    summary: string;
    negotiationEmail: string;
    tips: string[];
    source?: { name: string; url: string; asOf?: string };
    experienceBand?: string;
  } | null>(null);
  const [benchError, setBenchError] = useState('');

  // Cover letter state
  const [company, setCompany] = useState('Razorpay');
  const [notes, setNotes] = useState('');
  const [coverData, setCoverData] = useState<{ coverLetter: string; linkedinNote: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const runBenchmark = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setBenchError('');
    try {
      const { data } = await api.post(
        '/ai/salary-benchmark',
        { role, offeredLPA: Number(offeredLPA), city, experience: benchExp },
        { timeout: 60000 }
      );
      setSalaryData(data);
    } catch (err) {
      setBenchError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const runCover = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/ai/cover-letter', { company, role, notes }, { timeout: 60000 });
      setCoverData(data);
    } finally {
      setLoading(false);
    }
  };

  const copy = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const source = explorerData?.source;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="emerald">India Offer &amp; Outreach Studio</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">₹ LPA Salary Benchmark &amp; Cover Letter Lab</h1>
          <p className="text-sm text-slate-400">
            Salary bands come from the live Jobspiq India feed. No stored salary table is used.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl surface-sub p-1 text-xs">
          {[
            { id: 'explorer', label: 'Live Salary Explorer' },
            { id: 'salary', label: 'Offer Benchmark' },
            { id: 'cover', label: 'Cover Letter & LinkedIn' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'explorer' | 'salary' | 'cover')}
              className={`rounded-lg px-3.5 py-2 font-medium transition cursor-pointer ${
                tab === t.id ? 'bg-gradient-to-r from-[#E08A00] via-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]' : 'text-slate-400 hover:text-[#1B1433] light:hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'explorer' ? (
        <div className="space-y-6">
          <GlassCard>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Career Role</label>
                <select value={expRole} onChange={(e) => setExpRole(e.target.value)} className="select-control w-full rounded-xl px-3 py-2.5 text-sm">
                  {(roles.length ? roles : [{ title: expRole }]).map((r) => <option key={r.title} value={r.title}>{r.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Experience Band (from live feed)</label>
                <select value={expBand} onChange={(e) => setExpBand(e.target.value)} className="select-control w-full rounded-xl px-3 py-2.5 text-sm">
                  <option value="">All experience (overall median)</option>
                  {experienceOptions.map((b) => (
                    <option key={b.band} value={b.band}>{b.band}</option>
                  ))}
                </select>
              </div>
            </div>
          </GlassCard>

          {explorerLoading || (explorerFetching && !explorerData) ? (
            <GlassCard className="h-60 animate-pulse"><div /></GlassCard>
          ) : explorerError || !explorerData?.live ? (
            <GlassCard className="space-y-3">
              <h2 className="font-display text-lg font-semibold">Live salary data could not load</h2>
              <p className="text-sm text-slate-400">
                {explorerData?.error || extractErrorMessage(explorerError, 'The live feed is not available right now.')}
              </p>
              <button
                type="button"
                onClick={() => refetchExplorer()}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#1B1433] bg-[#FFCB3D] px-4 py-2 text-xs font-bold text-[#1B1433] shadow-[3px_3px_0_#1B1433] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry live fetch
              </button>
            </GlassCard>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <BadgePill tone="emerald">Live Jobspiq data as of {explorerData.source?.asOf || 'today'}</BadgePill>
                {explorerData.roleFamily && <BadgePill tone="violet">Role family: {explorerData.roleFamily}</BadgePill>}
                {explorerData.stale && <BadgePill tone="pink">Last saved snapshot</BadgePill>}
                {explorerData.source?.url && (
                  <a href={explorerData.source.url} target="_blank" rel="noreferrer" className="rounded-full border border-white/20 px-3 py-1 font-semibold text-[#4B2BD6] underline inline-flex items-center gap-1">
                    Source: {explorerData.source.name} ({explorerData.source.license}) <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {explorerData.bands && [
                  { label: 'P25 Entry', val: `₹${explorerData.bands.p25} LPA`, color: 'text-slate-300 light:text-slate-700' },
                  { label: 'P50 Median', val: `₹${explorerData.bands.p50} LPA`, color: 'text-[#4B2BD6]' },
                  { label: 'P75 Strong', val: `₹${explorerData.bands.p75} LPA`, color: 'text-[#1FA97A]' },
                  { label: 'P90 Top (model)', val: `₹${explorerData.bands.p90} LPA`, color: 'text-[#FF7B47]' },
                  { label: 'Est. Monthly In-Hand', val: formatINR(explorerData.monthlyInHandMedianINR || 0), color: 'text-[#B0246A]' },
                ].map((k) => (
                  <GlassCard key={k.label} className="space-y-1">
                    <div className="text-[11px] text-slate-400">{k.label}</div>
                    <div className={`font-display text-xl font-bold ${k.color}`}>{k.val}</div>
                  </GlassCard>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <GlassCard className="lg:col-span-7 space-y-3">
                  <h2 className="font-display text-lg font-semibold">Pay by Experience ({expRole})</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={explorerData.experienceProgression || []}>
                        <XAxis dataKey="band" stroke={ct.axisStroke} fontSize={10} />
                        <YAxis stroke={ct.axisStroke} fontSize={11} unit=" LPA" />
                        <Tooltip contentStyle={ct.tooltipStyle} />
                        <Legend />
                        <Line type="monotone" dataKey="medianLPA" name="Median LPA" stroke="#E08A00" strokeWidth={2.5} />
                        <Line type="monotone" dataKey="p75LPA" name="P75 LPA" stroke="#1FA97A" strokeWidth={2.5} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>

                <GlassCard className="lg:col-span-5 space-y-3">
                  <h2 className="font-display text-lg font-semibold">Skill Salary Premium (Live)</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={(explorerData.skillPremiums || []).slice(0, 6)} layout="vertical">
                        <XAxis type="number" stroke={ct.axisStroke} fontSize={10} unit=" LPA" />
                        <YAxis type="category" dataKey="skill" stroke={ct.axisStroke} fontSize={9} width={130} />
                        <Tooltip contentStyle={ct.tooltipStyle} />
                        <Bar dataKey="boostLPA" name="Above all-role median" radius={[0, 6, 6, 0]}>
                          {(explorerData.skillPremiums || []).slice(0, 6).map((_, i) => (
                            <Cell key={i} fill={i % 2 === 0 ? '#FF5EA8' : '#FFCB3D'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
              </div>

              {explorerData.experienceBands && (
                <GlassCard className="space-y-2">
                  <h2 className="font-display text-lg font-semibold">Live Salary Table (Jobspiq)</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="text-slate-400 text-left">
                        <tr>
                          <th className="py-2 pr-3">Experience band</th>
                          <th className="py-2 pr-3">Lower quartile</th>
                          <th className="py-2 pr-3">Median</th>
                          <th className="py-2 pr-3">Upper quartile</th>
                          <th className="py-2">Postings with stated pay</th>
                        </tr>
                      </thead>
                      <tbody>
                        {explorerData.experienceBands.map((b) => (
                          <tr key={b.band} className="border-t border-white/10">
                            <td className="py-2 pr-3 font-semibold">{b.band}</td>
                            <td className="py-2 pr-3">₹{b.q1LPA} LPA</td>
                            <td className="py-2 pr-3 text-[#1FA97A] font-semibold">₹{b.medianLPA} LPA</td>
                            <td className="py-2 pr-3">₹{b.q3LPA} LPA</td>
                            <td className="py-2">{b.statedSalaries.toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {explorerData.note && <p className="text-[11px] text-slate-500 pt-1">{explorerData.note}</p>}
                </GlassCard>
              )}
            </>
          )}
        </div>
      ) : tab === 'salary' ? (
        <div className="space-y-6">
          <GlassCard>
            <form onSubmit={runBenchmark} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="select-control w-full rounded-xl px-3 py-2.5 text-sm">
                  {(roles.length ? roles : [{ title: role }]).map((r) => <option key={r.title} value={r.title}>{r.title}</option>)}
                </select>
              </div>
              <InputField label="Offered CTC (₹ LPA)" type="number" step="0.5" value={offeredLPA} onChange={(e) => setOfferedLPA(e.target.value)} />
              <InputField label="Indian City (for the letter)" value={city} onChange={(e) => setCity(e.target.value)} />
              <div>
                <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Experience (live bands)</label>
                <select value={benchExp} onChange={(e) => setBenchExp(e.target.value)} className="select-control w-full rounded-xl px-3 py-2.5 text-sm">
                  <option value="">All experience</option>
                  {experienceOptions.map((b) => (
                    <option key={b.band} value={b.band}>{b.band}</option>
                  ))}
                </select>
              </div>
              <MagneticButton type="submit" disabled={loading} className="w-full">
                <IndianRupee className="h-4 w-4" /> {loading ? 'Analyzing...' : 'Benchmark CTC'}
              </MagneticButton>
            </form>
          </GlassCard>

          {benchError && (
            <GlassCard className="text-sm text-[#B4223A]">{benchError}</GlassCard>
          )}

          {salaryData && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <GlassCard className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold">Live Market Percentiles (₹ LPA)</h2>
                  <div className="flex gap-2">
                    <BadgePill tone="cyan">Est. In-Hand: {formatINR(salaryData.estMonthlyInHandINR)}/mo</BadgePill>
                    <BadgePill tone="emerald">Target: ₹{salaryData.targetLPA} LPA</BadgePill>
                  </div>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salaryData.percentiles}>
                      <XAxis dataKey="label" stroke={ct.axisStroke} fontSize={11} />
                      <YAxis stroke={ct.axisStroke} fontSize={11} unit=" LPA" />
                      <Tooltip contentStyle={ct.tooltipStyle} />
                      <Bar dataKey="lpa" radius={[8, 8, 0, 0]}>
                        {salaryData.percentiles.map((p, i) => (
                          <Cell key={p.label} fill={p.label === 'Your Offer' ? '#FF7B47' : i >= 3 ? '#1FA97A' : '#FF5EA8'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{salaryData.summary}</p>
                {salaryData.source && (
                  <p className="text-[11px] text-slate-500">
                    Live source: <a href={salaryData.source.url} target="_blank" rel="noreferrer" className="underline">{salaryData.source.name}</a> ({salaryData.source.asOf})
                  </p>
                )}
              </GlassCard>

              <GlassCard className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold">Counter-Offer Email Draft</h2>
                  <button onClick={() => copy(salaryData.negotiationEmail)} className="surface-sub rounded-xl px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer">
                    <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="surface-panel rounded-xl p-4 text-xs whitespace-pre-line leading-relaxed">
                  {salaryData.negotiationEmail}
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#4B2BD6]">Indian Offer Evaluation Tips</div>
                  {salaryData.tips.map((t, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1FA97A] shrink-0 mt-0.5" /> {t}
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <GlassCard className="lg:col-span-5">
            <form onSubmit={runCover} className="space-y-4">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Mail className="h-5 w-5 text-[#FF7B47]" /> Outreach Details
              </h2>
              <InputField label="Target Company" value={company} onChange={(e) => setCompany(e.target.value)} />
              <InputField label="Target Role" value={role} onChange={(e) => setRole(e.target.value)} />
              <div>
                <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Key Project / Highlight (Optional)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Built a low-latency RAG assistant for AICTE & NSP schemes"
                  className="field-control w-full rounded-xl p-3 text-xs"
                />
              </div>
              <MagneticButton type="submit" disabled={loading} className="w-full">
                <Sparkles className="h-4 w-4" /> {loading ? 'Drafting...' : 'Generate Cover Letter & LinkedIn Note'}
              </MagneticButton>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-7 space-y-4">
            {coverData ? (
              <>
                <div className="rounded-xl border border-[#6C47FF]/40 bg-[#FFCB3D]/10 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#4B2BD6]">LinkedIn India Recruiter Note</span>
                    <button onClick={() => copy(coverData.linkedinNote)} className="text-xs underline cursor-pointer">Copy</button>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{coverData.linkedinNote}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Formal Cover Letter</span>
                    <button onClick={() => copy(coverData.coverLetter)} className="surface-sub rounded-lg px-2.5 py-1 text-xs flex items-center gap-1 cursor-pointer">
                      <Copy className="h-3 w-3" /> {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="surface-panel rounded-xl p-4 text-xs whitespace-pre-line leading-relaxed">
                    {coverData.coverLetter}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-16 text-center text-sm text-slate-400">
                Enter a company &amp; role to generate a customized Indian cover letter and LinkedIn connection note.
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
};
