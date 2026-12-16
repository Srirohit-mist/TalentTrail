import React, { useState } from 'react';
import {
  GitBranch,
  DollarSign,
  Briefcase,
  Globe,
  Sparkles,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useUser } from '../context/UserContext';

const CAREER_DATABASE = {
  'Data Scientist': {
    title: 'Data Scientist',
    avgSalary: 126000,
    remotePct: 42,
    openings: 320,
    coreSkills: ['Python', 'SQL', 'Scikit-Learn', 'Statistics', 'Pandas', 'Machine Learning'],
    difficulty: 'Moderate',
  },
  'Machine Learning Engineer': {
    title: 'Machine Learning Engineer',
    avgSalary: 142000,
    remotePct: 46,
    openings: 240,
    coreSkills: ['PyTorch', 'Docker', 'Python', 'Kubernetes', 'MLOps', 'TensorFlow'],
    difficulty: 'Challenging',
  },
  'Data Analyst': {
    title: 'Data Analyst',
    avgSalary: 88000,
    remotePct: 35,
    openings: 280,
    coreSkills: ['SQL', 'Tableau', 'Excel', 'Power BI', 'Data Visualization', 'Python'],
    difficulty: 'Low',
  },
  'Data Engineer': {
    title: 'Data Engineer',
    avgSalary: 132000,
    remotePct: 39,
    openings: 210,
    coreSkills: ['SQL', 'Apache Spark', 'Airflow', 'Kafka', 'Python', 'AWS'],
    difficulty: 'Moderate',
  },
  'AI Researcher': {
    title: 'AI Researcher',
    avgSalary: 158000,
    remotePct: 40,
    openings: 95,
    coreSkills: ['Deep Learning', 'PyTorch', 'Mathematics', 'NLP', 'Computer Vision'],
    difficulty: 'High',
  },
};

export default function CareerComparisonPage() {
  const { userProfile } = useUser();
  const [role1, setRole1] = useState('Data Scientist');
  const [role2, setRole2] = useState('Machine Learning Engineer');
  const [role3, setRole3] = useState('Data Analyst');

  const selectedRoles = [
    CAREER_DATABASE[role1],
    CAREER_DATABASE[role2],
    CAREER_DATABASE[role3],
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
          <span>Side-by-Side Career Path Comparison</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
            Multi-Criteria Decision Matrix
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Evaluate 3 target specializations across salary distributions, skill overlaps, and workplace flexibility.
        </p>
      </div>

      {/* Selector Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Role 1', value: role1, setter: setRole1 },
          { label: 'Role 2', value: role2, setter: setRole2 },
          { label: 'Role 3', value: role3, setter: setRole3 },
        ].map((sel, idx) => (
          <div key={idx} className="p-3.5 rounded-2xl bg-[#131D33] border border-[#1F2E4D] space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {sel.label}
            </span>
            <select
              value={sel.value}
              onChange={(e) => sel.setter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-semibold focus:outline-none focus:border-blue-500"
            >
              {Object.keys(CAREER_DATABASE).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* Comparison Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {selectedRoles.map((roleData, idx) => {
          if (!roleData) return null;
          const matchingSkills = roleData.coreSkills.filter((s) =>
            userProfile.skills.some((us) => us.toLowerCase() === s.toLowerCase())
          );
          const overlapScore = Math.round((matchingSkills.length / roleData.coreSkills.length) * 100);

          return (
            <div
              key={idx}
              className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] hover:border-blue-500/40 shadow-xl space-y-5"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  Specialization {idx + 1}
                </span>
                <h3 className="text-lg font-bold text-white mt-2">{roleData.title}</h3>
                <span className="text-xs text-teal-400 font-semibold">
                  Transition: {roleData.difficulty}
                </span>
              </div>

              {/* Overlap Progress */}
              <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Your Current Match</span>
                  <span className="font-bold text-teal-400">{overlapScore}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-teal-400 rounded-full"
                    style={{ width: `${overlapScore}%` }}
                  />
                </div>
              </div>

              {/* Metrics */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center p-2.5 rounded-xl bg-slate-900/40 border border-slate-800">
                  <span className="text-slate-400 flex items-center space-x-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Average Compensation</span>
                  </span>
                  <span className="font-bold text-emerald-400">
                    ${Math.round(roleData.avgSalary / 1000)}k/yr
                  </span>
                </div>

                <div className="flex justify-between items-center p-2.5 rounded-xl bg-slate-900/40 border border-slate-800">
                  <span className="text-slate-400 flex items-center space-x-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Remote Opportunity</span>
                  </span>
                  <span className="font-bold text-white">{roleData.remotePct}%</span>
                </div>

                <div className="flex justify-between items-center p-2.5 rounded-xl bg-slate-900/40 border border-slate-800">
                  <span className="text-slate-400 flex items-center space-x-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                    <span>Active Postings</span>
                  </span>
                  <span className="font-bold text-white">{roleData.openings} jobs</span>
                </div>
              </div>

              {/* Required Skills Checklist */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Required Competency Profile
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {roleData.coreSkills.map((s, i) => {
                    const hasSkill = userProfile.skills.some(
                      (us) => us.toLowerCase() === s.toLowerCase()
                    );
                    return (
                      <span
                        key={i}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${
                          hasSkill
                            ? 'bg-teal-950/60 border-teal-500/40 text-teal-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {hasSkill ? '✓ ' : '+ '}
                        {s}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
