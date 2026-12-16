import React, { useEffect, useState } from 'react';
import {
  Cpu,
  TrendingUp,
  TrendingDown,
  Activity,
  Layers,
  ArrowRight,
  Filter,
  Sparkles,
} from 'lucide-react';
import { getSkillsTrending, getSkillCooccurrence } from '../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export default function SkillIntelligencePage() {
  const [trending, setTrending] = useState([]);
  const [cooccurrence, setCooccurrence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('trending'); // 'trending' | 'cooccurrence'

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [trendRes, coocRes] = await Promise.all([
          getSkillsTrending(),
          getSkillCooccurrence(),
        ]);
        setTrending(trendRes.leaderboard || []);
        setCooccurrence(coocRes.rules || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const surgingSkills = trending.filter((s) => s.trend === 'Surging');
  const decliningSkills = trending.filter((s) => s.trend === 'Declining');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <span>Skill Intelligence & Co-occurrence Matrix</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              Apriori / Association Mining
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Empirical skill co-occurrence frequencies, Support, Confidence, Lift metrics, and period-over-period growth trajectories.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-[#131D33] p-1 rounded-xl border border-[#1F2E4D]">
          <button
            onClick={() => setActiveTab('trending')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'trending'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Growth Trajectories
          </button>
          <button
            onClick={() => setActiveTab('cooccurrence')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'cooccurrence'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Co-occurrence Rules (Lift)
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs text-slate-400">Computing association rules and historical velocities...</p>
        </div>
      ) : activeTab === 'trending' ? (
        <div className="space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#131D33]/80 border border-[#1F2E4D]">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs">Surging Skills</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-emerald-400">{surgingSkills.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">Growth &gt; +20% period-over-period</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#131D33]/80 border border-[#1F2E4D]">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs">Declining Skills</span>
                <TrendingDown className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-2xl font-bold text-rose-400">{decliningSkills.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">Contraction &lt; -15% period-over-period</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#131D33]/80 border border-[#1F2E4D]">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs">Stable Core</span>
                <Activity className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl font-bold text-blue-400">
                {trending.length - surgingSkills.length - decliningSkills.length}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Consistent baseline demand</p>
            </div>
          </div>

          {/* Leaderboard Table */}
          <div className="rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Full Skill Demand Trajectory Leaderboard
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0E1524] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-5">Skill Name</th>
                    <th className="py-3 px-4">Early Period Count</th>
                    <th className="py-3 px-4">Late Period Count</th>
                    <th className="py-3 px-4">Total Frequency</th>
                    <th className="py-3 px-4">Growth Rate (%)</th>
                    <th className="py-3 px-4">Market Trajectory</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {trending.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/30 transition">
                      <td className="py-3 px-5 font-bold text-white flex items-center space-x-2">
                        <span>{row.skill}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">{row.early_period_count}</td>
                      <td className="py-3 px-4 text-slate-400">{row.late_period_count}</td>
                      <td className="py-3 px-4 font-semibold text-slate-200">{row.total_count}</td>
                      <td className="py-3 px-4 font-mono font-bold">
                        <span
                          className={
                            row.growth_rate_pct > 0
                              ? 'text-emerald-400'
                              : row.growth_rate_pct < 0
                              ? 'text-rose-400'
                              : 'text-slate-400'
                          }
                        >
                          {row.growth_rate_pct > 0 ? `+${row.growth_rate_pct}%` : `${row.growth_rate_pct}%`}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            row.trend === 'Surging'
                              ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-400'
                              : row.trend === 'Declining'
                              ? 'bg-rose-950/60 border-rose-500/30 text-rose-400'
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                          }`}
                        >
                          {row.trend}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Co-occurrence Association Table */
        <div className="rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] overflow-hidden shadow-xl space-y-4">
          <div className="p-5 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Pairwise Association Mining (Support, Confidence, Lift)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Lift &gt; 1.0 indicates skills that appear together far more frequently than expected by chance.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E1524] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-5">Antecedent (Skill A)</th>
                  <th className="py-3 px-4">Consequent (Skill B)</th>
                  <th className="py-3 px-4">Joint Co-occurrences</th>
                  <th className="py-3 px-4">Support</th>
                  <th className="py-3 px-4">Confidence</th>
                  <th className="py-3 px-4">Lift</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {cooccurrence.slice(0, 20).map((r, i) => (
                  <tr key={i} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-5 font-semibold text-blue-300">{r.skill_a}</td>
                    <td className="py-3 px-4 font-semibold text-teal-300">{r.skill_b}</td>
                    <td className="py-3 px-4 text-slate-300">{r.co_occurrence_count}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{(r.support * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{(r.confidence * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      {r.lift.toFixed(2)}x
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
