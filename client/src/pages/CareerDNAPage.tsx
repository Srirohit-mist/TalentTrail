import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dna, Sparkles, RefreshCw, Info } from 'lucide-react';
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell
} from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill, CircularRing } from '@/components/ui/Primitives';
import { useAppStore } from '@/store/useAppStore';
import { api, extractErrorMessage } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';

interface AnswerState {
  analytical: number;
  technical: number;
  leadership: number;
  creativity: number;
  communication: number;
}

// This mirrors computeCareerDNA() on the server exactly, so the live chart matches the saved result.
function computeLive(answers: AnswerState, user: NonNullable<ReturnType<typeof useAppStore.getState>['user']>, career: { title: string; requiredSkills: { name: string; priority: string; targetLevel: number }[] } | null) {
  const clamp = (n: number) => Math.max(0, Math.min(99, Math.round(n)));
  const skills = user.skills || [];
  const skillAvg = skills.length ? skills.reduce((a, b) => a + (b.level || 0), 0) / skills.length : null;
  const achievements = user.achievements?.length || 0;
  const interests = user.interests?.length || 0;

  let domainFit: number | null = null;
  let matchedCount = 0;
  let requiredCount = 0;
  if (career?.requiredSkills?.length) {
    requiredCount = career.requiredSkills.length;
    const lookup = new Map(skills.map((s) => [String(s.name).toLowerCase(), s.level || 0]));
    for (const req of career.requiredSkills) {
      const key = String(req.name).toLowerCase();
      let level = lookup.get(key);
      if (level === undefined) {
        const hit = [...lookup.entries()].find(([n]) => n.includes(key) || key.includes(n));
        if (hit) level = hit[1];
      }
      if (level !== undefined) {
        matchedCount += 1;
        domainFit = (domainFit || 0) + (level / (req.targetLevel || 80)) * 100;
      }
    }
    domainFit = matchedCount && domainFit !== null ? Math.min(99, Math.round(domainFit / matchedCount)) : 0;
  }

  const analytical = clamp(skillAvg !== null ? answers.analytical * 0.65 + skillAvg * 0.35 : answers.analytical);
  const technical = clamp(skillAvg !== null ? answers.technical * 0.55 + skillAvg * 0.45 : answers.technical);
  const leadership = clamp(answers.leadership);
  const creativity = clamp(answers.creativity);
  const communication = clamp(answers.communication);
  const resolvedDomainFit = domainFit !== null ? domainFit : clamp((analytical + technical + communication) / 3);
  const overallCompatibility = clamp((analytical + technical + leadership + creativity + communication + resolvedDomainFit) / 6);

  const hasEvidence =
    skills.length > 0 || achievements > 0 || interests > 0 || matchedCount > 0 ||
    Object.values(answers).some((v) => Number(v) > 0);

  let archetype = hasEvidence ? 'Applied Systems Builder' : 'Not enough data yet';
  if (hasEvidence) {
    if (technical >= 80 && analytical >= 80) archetype = 'Deep-Tech AI & Systems Builder';
    else if (creativity >= technical && creativity >= leadership) archetype = 'Product & Experience Crafter';
    else if (leadership >= analytical && leadership >= technical) archetype = 'Strategic Engineering Lead';
    else if (communication >= technical) archetype = 'Technical Communicator & Bridge Builder';
  }

  const labelMap: Record<string, string> = {
    analytical: 'Analytical Problem Solving',
    technical: 'Technical Depth',
    leadership: 'Team Ownership',
    creativity: 'Product Creativity',
    communication: 'Communication',
    domainFit: `Domain Fit (${career?.title || user.preferences?.targetRole || 'Target Role'})`,
  };
  const sorted = Object.entries({ analytical, technical, leadership, creativity, communication, domainFit: resolvedDomainFit }).sort((a, b) => b[1] - a[1]);
  const strengths = sorted.slice(0, 3).map(([k, v]) => `${labelMap[k]} (${v}%)`);
  const weakest = sorted[sorted.length - 1];
  const targetRole = career?.title || user.preferences?.targetRole || 'your target role';
  const summary = hasEvidence
    ? `Scores are calculated from your ${skills.length} saved skill${skills.length === 1 ? '' : 's'}${
        skillAvg !== null ? ` (average level ${Math.round(skillAvg)}%)` : ' (no skill levels saved yet)'
      }, ${achievements} achievement${achievements === 1 ? '' : 's'}, ${interests} interest${interests === 1 ? '' : 's'}${
        career?.requiredSkills?.length ? ` and ${matchedCount} of ${requiredCount} skills required for ${career.title}` : ''
      }. Your strongest area is ${strengths[0]}. Your lowest area is ${labelMap[weakest[0]]} (${weakest[1]}%). Overall compatibility with ${targetRole}: ${overallCompatibility}%.`
    : `Nothing to score yet. Add your skills (with levels), achievements and interests in your profile, or move the self-assessment sliders, and every number here is recalculated from that evidence.`;

  return {
    analytical, technical, leadership, creativity, communication,
    domainFit: resolvedDomainFit, overallCompatibility, archetype, strengths, summary,
    weakestArea: { key: weakest[0], label: labelMap[weakest[0]], value: weakest[1] },
    basis: { skillAvg: skillAvg !== null ? Math.round(skillAvg) : null, skillCount: skills.length, achievements, interests, matchedRequiredSkills: matchedCount, requiredSkills: requiredCount, targetRole },
  };
}

const sliderFallback = (user: NonNullable<ReturnType<typeof useAppStore.getState>['user']>) => {
  const skills = user.skills || [];
  const skillAvg = skills.length ? Math.round(skills.reduce((a, b) => a + (b.level || 0), 0) / skills.length) : null;
  return {
    technical: skillAvg ?? 0,
    analytical: skillAvg !== null ? Math.round(skillAvg * 0.92) : 0,
    leadership: Math.min(95, (user.achievements?.length || 0) * 15),
    creativity: Math.min(95, (user.interests?.length || 0) * 8),
    communication: 0,
  };
};

export const CareerDNAPage: React.FC = () => {
  const { user, setUser } = useAppStore();
  const ct = useChartTheme();
  const dna = user?.careerDNA;

  const { data: careersData } = useQuery({
    queryKey: ['careers-for-dna'],
    queryFn: async () => (await api.get('/careers?limit=50')).data as { careers: { title: string; category: string; requiredSkills: { name: string; priority: string; targetLevel: number }[] }[] },
  });

  const targetRole = user?.preferences?.targetRole || 'AI Engineer';
  const career = useMemo(
    () => careersData?.careers?.find((c) => c.title.toLowerCase() === targetRole.toLowerCase()) || null,
    [careersData, targetRole]
  );

  const [answers, setAnswers] = useState<AnswerState>(() => {
    const fb = user ? sliderFallback(user) : { analytical: 0, technical: 0, leadership: 0, creativity: 0, communication: 0 };
    return {
      analytical: dna?.analytical ?? fb.analytical,
      technical: dna?.technical ?? fb.technical,
      leadership: dna?.leadership ?? fb.leadership,
      creativity: dna?.creativity ?? fb.creativity,
      communication: dna?.communication ?? fb.communication,
    };
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [savedAt, setSavedAt] = useState<string>('');

  const pristine =
    dna &&
    answers.analytical === dna.analytical &&
    answers.technical === dna.technical &&
    answers.leadership === dna.leadership &&
    answers.creativity === dna.creativity &&
    answers.communication === dna.communication;

  const live = user ? computeLive(answers, user, career) : null;

  const runAnalysis = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const { data } = await api.post('/user/career-dna', { answers, targetRole }, { timeout: 60000 });
      if (data.user) setUser(data.user);
      setSavedAt(new Date().toLocaleTimeString('en-IN'));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const radarData = live
    ? [
        { trait: 'Analytical', value: live.analytical },
        { trait: 'Technical', value: live.technical },
        { trait: 'Leadership', value: live.leadership },
        { trait: 'Creativity', value: live.creativity },
        { trait: 'Communication', value: live.communication },
        { trait: 'Domain Fit', value: live.domainFit },
      ]
    : [];

  const skillBars = (user?.skills || []).map((s) => ({ name: s.name, level: s.level }));
  const colors = ['#FF5EA8', '#FFCB3D', '#FF7B47', '#1FA97A', '#E08A00', '#FFCB3D'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="violet">Career DNA Analysis</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">Competency & Compatibility Diagnostics</h1>
          <p className="text-sm text-slate-400">
            Move the sliders to change each trait. Every score updates live with the same formula the server uses.
          </p>
        </div>
        <MagneticButton onClick={runAnalysis} disabled={analyzing}>
          <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
          {analyzing ? 'Saving DNA...' : 'Save Career DNA Analysis'}
        </MagneticButton>
      </div>

      {error && <div className="rounded-xl border border-[#E8364B]/40 bg-[#E8364B]/15 px-4 py-3 text-xs text-[#B4223A]">{error}</div>}

      {live && (
        <>
          <GlassCard>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-400">Career Archetype</span>
                <h2 className="font-display text-2xl font-bold aurora-gradient-text flex items-center gap-2">
                  <Dna className="h-6 w-6 text-[#4B2BD6]" /> {live.archetype}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {live.strengths.map((s) => (
                  <BadgePill key={s} tone="cyan">{s}</BadgePill>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 py-2">
              <CircularRing value={live.analytical} label="Analytical" color="#FF5EA8" />
              <CircularRing value={live.technical} label="Technical Depth" color="#FFCB3D" />
              <CircularRing value={live.leadership} label="Leadership" color="#FF7B47" />
              <CircularRing value={live.creativity} label="Creativity" color="#FFCB3D" />
              <CircularRing value={live.communication} label="Communication" color="#1FA97A" />
              <CircularRing value={live.overallCompatibility} label="Compatibility" color="#E08A00" />
            </div>

            <p className="mt-5 rounded-xl border border-white/10 bg-white/5 p-3.5 text-sm text-slate-300 flex items-start gap-2.5">
              <Sparkles className="h-4 w-4 text-[#4B2BD6] shrink-0 mt-0.5" />
              <span>{live.summary}</span>
            </p>
            <p className="mt-3 text-[11px] text-slate-400 flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5" />
              {pristine && dna
                ? 'Live values match your saved DNA result.'
                : 'Live preview. Values changed since the last save. Click "Save Career DNA Analysis" to store them.'}
              {savedAt ? ` Last saved at ${savedAt}.` : ''}
            </p>
          </GlassCard>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <GlassCard className="lg:col-span-5 space-y-4">
              <h3 className="font-display text-lg font-semibold">Self-Assessment Traits</h3>
              {[
                { key: 'analytical', label: 'Analytical & Problem Solving' },
                { key: 'technical', label: 'Technical Engineering Execution' },
                { key: 'leadership', label: 'Team Ownership & Leadership' },
                { key: 'creativity', label: 'Product & Design Creativity' },
                { key: 'communication', label: 'Technical Communication' },
              ].map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{item.label}</span>
                    <span className="font-mono text-[#4B2BD6]">{answers[item.key as keyof AnswerState]}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={99}
                    value={answers[item.key as keyof AnswerState]}
                    onChange={(e) => setAnswers({ ...answers, [item.key]: Number(e.target.value) })}
                    className="w-full accent-[#FF5EA8]"
                  />
                </div>
              ))}
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] text-slate-400 space-y-1">
                <div><b>Technical</b> = 55% slider + 45% your average saved skill level{live.basis.skillAvg !== null ? ` (${live.basis.skillAvg}%)` : ' (not saved yet)'}</div>
                <div><b>Analytical</b> = 65% slider + 35% your average saved skill level</div>
                <div><b>Domain Fit</b> = your saved skills vs {live.basis.targetRole}: {live.basis.matchedRequiredSkills}/{live.basis.requiredSkills} matched</div>
                <div><b>Compatibility</b> = average of all 6 scores</div>
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-7 space-y-6">
              <div>
                <h3 className="font-display text-lg font-semibold mb-2">Career DNA Radar Chart (live)</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke={ct.gridStroke} />
                      <PolarAngleAxis dataKey="trait" tick={{ fill: ct.tickFill, fontSize: 12 }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar dataKey="value" stroke="#FF7B47" fill="#FF5EA8" fillOpacity={0.5} isAnimationActive={false} />
                      <Tooltip contentStyle={ct.tooltipStyle} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold mb-2">Stored Skill Strengths</h3>
                {skillBars.length ? (
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={skillBars}>
                        <XAxis dataKey="name" tick={{ fill: ct.tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} hide />
                        <Tooltip contentStyle={ct.tooltipStyle} />
                        <Bar dataKey="level" radius={[8, 8, 0, 0]}>
                          {skillBars.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No skills saved yet. Add skills in your Profile to see them here.</p>
                )}
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
};
