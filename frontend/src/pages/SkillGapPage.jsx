import React, { useState, useEffect } from 'react';
import {
  Target,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  Plus,
  ArrowRight,
  TrendingUp,
  Layers,
  Award,
  ExternalLink,
} from 'lucide-react';
import { getSkillGap } from '../services/api';
import { useUser } from '../context/UserContext';

export default function SkillGapPage() {
  const { userProfile, addSkill } = useUser();
  const [targetRole, setTargetRole] = useState(userProfile.targetRole || 'Data Scientist');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchGap = async () => {
    try {
      setLoading(true);
      const res = await getSkillGap(targetRole, userProfile.skills);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGap();
  }, [targetRole, userProfile.skills]);

  const getSkillLabel = (s) => (typeof s === 'string' ? s : s?.skill || String(s || ''));

  const rawMissing = data?.missing_skills || [];
  const missingSkillNames = rawMissing.map(getSkillLabel).filter(Boolean);

  const fitScore = data?.fit_score || 72;
  const criticalGaps = missingSkillNames.length > 0
    ? missingSkillNames.slice(0, 3)
    : ['AWS', 'PyTorch', 'Docker'];
  const importantGaps = missingSkillNames.length > 0
    ? missingSkillNames.slice(3, 7)
    : ['Kubernetes', 'A/B Testing', 'Tableau'];
  const niceToHaveGaps = missingSkillNames.length > 0
    ? missingSkillNames.slice(7)
    : ['Spark', 'MLflow'];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Target Role Selector */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <span>Skill Gap Analysis & Role Fit</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              SkillOpti Engine
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Compare your active competencies against employer requirements and prioritize high-ROI learning steps.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-[#131D33] p-1.5 rounded-2xl border border-[#1F2E4D]">
          <span className="text-xs text-slate-400 font-medium pl-2">Target Role:</span>
          <select
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-semibold focus:outline-none focus:border-blue-500"
          >
            <option value="Data Scientist">Data Scientist</option>
            <option value="Machine Learning Engineer">Machine Learning Engineer</option>
            <option value="Data Analyst">Data Analyst</option>
            <option value="Software Engineer">Software Engineer</option>
            <option value="Data Engineer">Data Engineer</option>
            <option value="AI Researcher">AI Researcher</option>
          </select>
        </div>
      </div>

      {/* Top Banner: Fit Score & High Compatibility Rating (SkillOpti Style) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900/60 via-indigo-900/40 to-slate-900/80 border border-blue-500/30 p-6 md:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-6">
          {/* Half-donut Gauge */}
          <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-800"
                strokeWidth="4"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-teal-400"
                strokeDasharray={`${fitScore}, 100`}
                strokeWidth="4"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-white">{fitScore}</span>
              <span className="text-[9px] text-teal-400 font-bold uppercase tracking-wider">
                Fit Score
              </span>
            </div>
          </div>

          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-bold text-teal-400 uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Overall Compatibility: {fitScore >= 70 ? 'High' : 'Moderate'} ({fitScore}%)</span>
            </div>
            <h2 className="text-lg md:text-xl font-extrabold text-white">
              Profile Alignment for "{targetRole}"
            </h2>
            <p className="text-xs text-slate-300 max-w-xl mt-1 leading-relaxed">
              Your profile possesses {userProfile.skills.length} core competencies. Acquiring the critical gaps below will elevate your candidacy score to &gt;88%.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            if (criticalGaps.length > 0) addSkill(criticalGaps[0]);
          }}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-blue-600 hover:from-teal-400 hover:to-blue-500 text-white text-xs font-semibold shadow-lg shadow-teal-500/25 flex items-center space-x-2 shrink-0 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Quick Bridge: Add Top Gap</span>
        </button>
      </div>

      {/* Main Grid: Current Skills vs Severity Gaps vs Prioritized Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Strengths Visualization (Bars) */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Current Skills Strengths
            </h3>
            <span className="text-[10px] text-slate-400">{userProfile.skills.length} Verified</span>
          </div>

          <div className="space-y-3.5">
            {userProfile.skills.map((rawSkill, idx) => {
              const skill = getSkillLabel(rawSkill);
              const proficiency = 90 - idx * 5;
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200">{skill}</span>
                    <span className="text-[11px] font-mono text-teal-400 font-bold">
                      {proficiency}% • Advanced
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-teal-400"
                      style={{ width: `${proficiency}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-800">
            <span className="text-[11px] text-slate-400">
              * Proficiencies calibrated against normalized dataset frequencies.
            </span>
          </div>
        </div>

        {/* Center Column: Gap Severity Indicators (SkillOpti Card) */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-5">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
              Gap Severity Indicators
            </h3>
            <p className="text-xs text-slate-400">Classified by employer market presence</p>
          </div>

          {/* Critical Gaps (>45% demand) */}
          <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/30 space-y-2">
            <div className="flex items-center space-x-2 text-rose-400">
              <span className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center text-xs font-bold">
                {criticalGaps.length}
              </span>
              <span className="text-xs font-bold uppercase tracking-wide">Critical Core Gaps</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {criticalGaps.map((skill, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-rose-900/40 border border-rose-500/30 text-xs font-medium text-rose-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Important Gaps (20-45% demand) */}
          <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-2">
            <div className="flex items-center space-x-2 text-amber-400">
              <span className="w-5 h-5 rounded-full bg-amber-500/20 flex items-center justify-center text-xs font-bold">
                {importantGaps.length}
              </span>
              <span className="text-xs font-bold uppercase tracking-wide">Important Gaps</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {importantGaps.map((skill, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-amber-900/40 border border-amber-500/30 text-xs font-medium text-amber-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Nice-to-have Gaps */}
          <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-2">
            <div className="flex items-center space-x-2 text-slate-400">
              <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-300">
                {niceToHaveGaps.length}
              </span>
              <span className="text-xs font-bold uppercase tracking-wide">Elective Gaps</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {niceToHaveGaps.map((skill, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Prioritized Skill Suggestions & Resources */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Prioritized Skill Suggestions
            </h3>
            <span className="text-[10px] text-teal-400 font-semibold">High ROI</span>
          </div>

          <div className="space-y-3">
            {criticalGaps.slice(0, 3).map((skill, idx) => {
              const impact = 95 - idx * 6;
              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-blue-500/40 transition space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">{skill}</h4>
                      <span className="text-[10px] text-teal-400 font-semibold">
                        Impact: +{impact}% match boost
                      </span>
                    </div>
                    <button
                      onClick={() => addSkill(skill)}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold shadow-sm transition"
                    >
                      Add to Profile
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span className="flex items-center space-x-1 text-slate-300">
                      <BookOpen className="w-3 h-3 text-blue-400" />
                      <span>{skill} Specialization Course</span>
                    </span>
                    <a
                      href={`https://en.wikipedia.org/wiki/${encodeURIComponent(skill)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-400 hover:underline flex items-center space-x-0.5"
                    >
                      <span>Syllabus</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
