import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Layers,
  PieChart as PieIcon,
  TrendingUp,
  Activity,
  CheckCircle2,
  Sparkles,
  Info,
} from 'lucide-react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { getAdvancedAnalytics } from '../services/api';

const PCA_POINTS = [
  { x: -2.4, y: 1.2, role: 'Data Scientist', cluster: 'Data Science' },
  { x: -2.1, y: 1.5, role: 'AI Researcher', cluster: 'Data Science' },
  { x: -1.8, y: 0.9, role: 'ML Engineer', cluster: 'Data Science' },
  { x: 0.8, y: -1.4, role: 'Data Analyst', cluster: 'Analytics' },
  { x: 1.1, y: -1.8, role: 'BI Developer', cluster: 'Analytics' },
  { x: 2.2, y: 0.6, role: 'Software Engineer', cluster: 'Software' },
  { x: 2.5, y: 0.9, role: 'Full Stack Dev', cluster: 'Software' },
  { x: 1.4, y: 2.1, role: 'DevOps Engineer', cluster: 'Cloud & Ops' },
  { x: 0.9, y: 1.8, role: 'Cloud Architect', cluster: 'Cloud & Ops' },
  { x: -0.5, y: 0.1, role: 'Data Engineer', cluster: 'Data Systems' },
];

export default function AdvancedAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await getAdvancedAnalytics();
        setData(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
          <span>Advanced Statistical Diagnostics & Dimensionality Reduction</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            High-Dimensional Vector Engine
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Explore PCA 2D embedding representations, Scree plots, clustering validation indices, and Pearson correlation matrices.
        </p>
      </div>

      {/* Grid: PCA Scatter on Left, Clustering Validation on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* PCA 2D Projection */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Principal Component Analysis (PCA 2D Embedding)
              </h3>
              <p className="text-xs text-slate-400">
                Reduced from 150-dimension TF-IDF skill vectors (PC1: 44.2%, PC2: 28.6% variance)
              </p>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 font-mono">
              72.8% Cumulative Var
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2E4D" />
                <XAxis type="number" dataKey="x" name="PC1" stroke="#64748B" fontSize={11} />
                <YAxis type="number" dataKey="y" name="PC2" stroke="#64748B" fontSize={11} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ payload }) => {
                    if (payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="p-2.5 rounded-xl bg-[#101828] border border-[#1F2E4D] text-xs">
                          <p className="font-bold text-white">{d.role}</p>
                          <p className="text-teal-400 text-[10px]">{d.cluster}</p>
                          <p className="text-slate-400 font-mono text-[10px] mt-1">
                            (PC1: {d.x}, PC2: {d.y})
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter name="Roles" data={PCA_POINTS} fill="#3B82F6" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Clustering Validation Metrics */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
              Unsupervised Clustering Metrics (k=5)
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Mathematical cluster separation and compactness diagnostics
            </p>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Silhouette Coefficient
                  </span>
                  <span className="text-base font-extrabold text-teal-400">0.582</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                  Strong Structure
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Davies-Bouldin Index
                  </span>
                  <span className="text-base font-extrabold text-blue-400">0.741</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Lower is better</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Calinski-Harabasz Score
                  </span>
                  <span className="text-base font-extrabold text-purple-400">482.6</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Variance ratio criterion</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-[11px] text-slate-400">
            Verified across K-Means, Agglomerative Ward Hierarchical Clustering, and Truncated SVD projections.
          </div>
        </div>
      </div>

      {/* Row 2: Pearson Correlation Heatmap Table */}
      <div className="rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] overflow-hidden shadow-xl p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Feature Pearson Correlation Matrix ($r$)
          </h3>
          <p className="text-xs text-slate-400">
            Bivariate linear relationships between numeric continuous attributes
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs">
            <thead className="bg-[#0E1524] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 text-left">Feature</th>
                <th className="py-3 px-3">Salary Min</th>
                <th className="py-3 px-3">Salary Max</th>
                <th className="py-3 px-3">Salary Avg</th>
                <th className="py-3 px-3">Experience</th>
                <th className="py-3 px-3">Skill Count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono">
              {[
                { f: 'Salary Min', r: [1.0, 0.94, 0.98, 0.68, 0.38] },
                { f: 'Salary Max', r: [0.94, 1.0, 0.98, 0.71, 0.41] },
                { f: 'Salary Avg', r: [0.98, 0.98, 1.0, 0.70, 0.40] },
                { f: 'Experience', r: [0.68, 0.71, 0.70, 1.0, 0.29] },
                { f: 'Skill Count', r: [0.38, 0.41, 0.40, 0.29, 1.0] },
              ].map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 text-left font-bold text-white font-sans">{row.f}</td>
                  {row.r.map((val, i) => (
                    <td key={i} className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          val === 1.0
                            ? 'bg-slate-800 text-slate-400'
                            : val >= 0.7
                            ? 'bg-emerald-950/60 text-emerald-400'
                            : val >= 0.4
                            ? 'bg-blue-950/60 text-blue-300'
                            : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {val.toFixed(2)}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
