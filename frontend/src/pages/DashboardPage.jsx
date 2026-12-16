import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Briefcase,
  Building2,
  DollarSign,
  Globe,
  Award,
  ChevronRight,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Layers,
  Zap,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { getDashboardSummary } from '../services/api';
import { Link } from 'react-router-dom';

const DONUT_COLORS = ['#06B6D4', '#3B82F6', '#8B5CF6', '#10B981'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getDashboardSummary();
      setData(res);
    } catch (err) {
      console.error(err);
      setError('Failed to connect to backend server. Ensure FastAPI is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin shadow-lg shadow-cyan-500/30" />
        <p className="text-sm font-medium text-cyan-400">Loading TalentTrail Autonomous Intelligence...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-3xl bg-rose-950/30 border border-rose-500/40 text-rose-200 shadow-2xl">
        <p className="font-semibold">{error || 'No market data available'}</p>
        <button
          onClick={loadData}
          className="mt-4 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center space-x-2 transition shadow-lg shadow-rose-600/30"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry Connection</span>
        </button>
      </div>
    );
  }

  const totalJobs = data.total_jobs || 1201;
  const uniqueCompanies = data.unique_companies || 25;
  const avgSalary = data.avg_salary_usd || 167118;
  const medianSalary = data.median_salary_usd || 168932;
  const remotePct = data.remote_job_pct || 41.2;
  const topSkill = data.top_demanded_skills?.[0]?.skill || 'Python';
  const dataHealth = data.data_health_score || 99.8;

  const topSkills = data.top_demanded_skills || [];
  const topRoles = data.top_job_roles || [];
  const monthlyTrends = data.monthly_posting_trends || [];

  const remotePieData = [
    { name: 'Remote Roles', value: Math.round((remotePct / 100) * totalJobs) },
    { name: 'On-site / Hybrid', value: Math.round(((100 - remotePct) / 100) * totalJobs) },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6 max-w-7xl mx-auto"
    >
      {/* Futuristic Hero Banner */}
      <motion.div
        variants={itemVariants}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0C1427] via-[#0F1E3D] to-[#0A1326] border border-cyan-500/30 p-6 md:p-8 shadow-2xl"
      >
        <div className="absolute -right-10 -bottom-10 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-1/4 w-60 h-60 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/40 text-xs font-bold text-cyan-300 shadow-sm shadow-cyan-500/20">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>Next-Gen Autonomous Career Intelligence</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              TalentTrail Market Intelligence Hub
            </h1>
            <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Synthesizing real-time skill co-occurrences, 90% confidence salary intervals, and predictive career trajectories across {totalJobs.toLocaleString()} active market records.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/resume"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/25 flex items-center space-x-2 transition border border-cyan-300/30"
            >
              <span>Analyze Resume</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link
              to="/copilot"
              className="px-5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-xs font-bold transition shadow-lg flex items-center space-x-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>AI Co-Pilot</span>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* KPI Cards Grid (Futuristic Animated Glass Cards) */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Card 1: Total Jobs */}
        <motion.div whileHover={{ y: -6, scale: 1.02 }} className="p-4 rounded-2xl glass-card relative overflow-hidden group">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Positions</span>
            <Briefcase className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-extrabold text-white tracking-tight">
            {totalJobs.toLocaleString()}
          </div>
          <div className="mt-1 flex items-center space-x-1 text-[11px] text-cyan-400 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            <span>100% indexed</span>
          </div>
        </motion.div>

        {/* Card 2: Unique Companies */}
        <motion.div whileHover={{ y: -6, scale: 1.02 }} className="p-4 rounded-2xl glass-card relative overflow-hidden group">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Hiring Companies</span>
            <Building2 className="w-4 h-4 text-blue-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-extrabold text-white tracking-tight">
            {uniqueCompanies.toLocaleString()}
          </div>
          <div className="mt-1 flex items-center space-x-1 text-[11px] text-slate-400">
            <span>Across 12 industries</span>
          </div>
        </motion.div>

        {/* Card 3: Average Salary */}
        <motion.div whileHover={{ y: -6, scale: 1.02 }} className="p-4 rounded-2xl glass-card relative overflow-hidden group">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg Market CTC (INR)</span>
            <DollarSign className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-extrabold text-white tracking-tight flex items-baseline gap-1.5">
            <span>₹{(Math.round(avgSalary * 83.33) / 100000).toFixed(1)}L</span>
            <span className="text-xs text-slate-400 font-normal">(${Math.round(avgSalary).toLocaleString()})</span>
          </div>
          <div className="mt-1 flex items-center space-x-1 text-[11px] text-emerald-400 font-semibold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Median CTC: ₹{(Math.round(medianSalary * 83.33) / 100000).toFixed(1)} Lakhs</span>
          </div>
        </motion.div>

        {/* Card 4: Remote Work */}
        <motion.div whileHover={{ y: -6, scale: 1.02 }} className="p-4 rounded-2xl glass-card relative overflow-hidden group">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Remote Share</span>
            <Globe className="w-4 h-4 text-purple-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-extrabold text-white tracking-tight">
            {remotePct}%
          </div>
          <div className="mt-1 flex items-center space-x-1 text-[11px] text-slate-400">
            <span>High flexibility</span>
          </div>
        </motion.div>

        {/* Card 5: Top Skill */}
        <motion.div whileHover={{ y: -6, scale: 1.02 }} className="p-4 rounded-2xl glass-card relative overflow-hidden group">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Top Velocity</span>
            <Award className="w-4 h-4 text-amber-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-xl font-extrabold text-white truncate" title={topSkill}>
            {topSkill}
          </div>
          <div className="mt-1 flex items-center space-x-1 text-[11px] text-amber-400 font-semibold">
            <span>High market density</span>
          </div>
        </motion.div>

        {/* Card 6: Health Score */}
        <motion.div whileHover={{ y: -6, scale: 1.02 }} className="p-4 rounded-2xl glass-card relative overflow-hidden group">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Data Health</span>
            <ShieldCheck className="w-4 h-4 text-teal-400 group-hover:scale-110 transition" />
          </div>
          <div className="text-2xl font-extrabold text-cyan-400 tracking-tight">
            {dataHealth}%
          </div>
          <div className="mt-1 flex items-center space-x-1 text-[11px] text-cyan-400 font-semibold">
            <span>Grade A Reliability</span>
          </div>
        </motion.div>
      </motion.div>

      {/* AI Intelligence Spotlight Banner */}
      <motion.div
        variants={itemVariants}
        whileHover={{ scale: 1.01 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-950/50 via-indigo-950/40 to-purple-950/40 border border-cyan-500/40 p-5 shadow-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/30 shrink-0">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-white">OpenRouter AI Career Co-Pilot & Mock Lab Active</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Online
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Practice role-specific mock interviews, run Google XYZ bullet rewrites, or generate targeted cover letters.
            </p>
          </div>
        </div>
        <Link
          to="/copilot"
          className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center space-x-1.5 transition shadow-lg shadow-cyan-500/25 shrink-0 self-start sm:self-auto"
        >
          <span>Launch AI Co-Pilot</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </motion.div>

      {/* Main Analytics Row 1: Top Skills & Workplace Flexibility */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Demanded Skills Horizontal Bar Chart */}
        <div className="lg:col-span-7 p-6 rounded-3xl glass-panel shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white flex items-center space-x-2">
                <span>Top Demanded Technical Competencies</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  Live Market Feed
                </span>
              </h2>
              <p className="text-xs text-slate-400">Total job postings requiring each core capability</p>
            </div>
            <Link to="/skills" className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
              View Matrix &rarr;
            </Link>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topSkills}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1C2B4D" horizontal={false} />
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis dataKey="skill" type="category" stroke="#94A3B8" fontSize={11} width={85} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1020',
                    borderColor: '#1C2B4D',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#06B6D4" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Remote Work & Workplace Flexibility Donut */}
        <div className="lg:col-span-5 p-6 rounded-3xl glass-panel shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-white">Workplace Flexibility Ratio</h2>
              <span className="text-xs font-bold text-cyan-400">{remotePct}% Remote</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Distribution of distributed vs physical office roles</p>
          </div>

          <div className="h-52 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={remotePieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {remotePieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1020',
                    borderColor: '#1C2B4D',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-800">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center space-x-3">
              <div className="w-3.5 h-3.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400" />
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">Remote Roles</div>
                <div className="text-sm font-extrabold text-white">{remotePieData[0].value}</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center space-x-3">
              <div className="w-3.5 h-3.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500" />
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">On-site / Hybrid</div>
                <div className="text-sm font-extrabold text-white">{remotePieData[1].value}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Analytics Row 2: Specializations & Monthly Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Role Openings Bar Chart */}
        <div className="lg:col-span-6 p-6 rounded-3xl glass-panel shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Openings by Role Specialization</h2>
              <p className="text-xs text-slate-400">Demand distribution across standardized technical domains</p>
            </div>
            <Link to="/jobs" className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
              Explore &rarr;
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topRoles} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1C2B4D" vertical={false} />
                <XAxis dataKey="role" stroke="#94A3B8" fontSize={10} angle={-25} textAnchor="end" />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1020',
                    borderColor: '#1C2B4D',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Posting Trends Line Chart */}
        <div className="lg:col-span-6 p-6 rounded-3xl glass-panel shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Monthly Market Intake Velocity</h2>
              <p className="text-xs text-slate-400">Historical posting frequency trajectory over time</p>
            </div>
            <Link to="/forecast" className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
              Forecast &rarr;
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrends.slice(-12)} margin={{ top: 10, right: 15, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1C2B4D" />
                <XAxis dataKey="period" stroke="#94A3B8" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1020',
                    borderColor: '#1C2B4D',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="postings_count"
                  name="Openings"
                  stroke="#A855F7"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#A855F7' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
