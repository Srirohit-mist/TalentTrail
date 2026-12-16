import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  TrendingUp,
  DollarSign,
  Briefcase,
  ArrowRight,
  CheckCircle2,
  Plus,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { simulateSkillAddition } from '../services/api';
import { useUser } from '../context/UserContext';

const QUICK_SKILLS = ['PyTorch', 'AWS', 'Docker', 'Kubernetes', 'Apache Spark', 'TensorFlow', 'Snowflake', 'MLflow'];

export default function CareerSimulatorPage() {
  const { userProfile, addSkill } = useUser();
  const [hypotheticalSkill, setHypotheticalSkill] = useState('PyTorch');
  const [simulationResult, setSimulationResult] = useState(null);
  const [simulating, setSimulating] = useState(false);

  const runSimulation = async (skillToSimulate = hypotheticalSkill) => {
    if (!skillToSimulate.trim()) return;
    try {
      setSimulating(true);
      const res = await simulateSkillAddition(userProfile.skills, skillToSimulate.trim());
      setSimulationResult(res);
    } catch (err) {
      console.error(err);
      alert('Error running career simulation');
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
          <span>Career Future Simulator (What-If Analysis)</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
            Counterfactual Simulation
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Simulate acquiring a candidate skill and observe counterfactual market shifts: match score delta, unlocked opportunities, and salary uplift.
        </p>
      </div>

      {/* Simulator Control Box */}
      <div className="p-6 md:p-8 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-5">
        <div>
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
            Select or Enter Hypothetical Skill
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={hypotheticalSkill}
              onChange={(e) => setHypotheticalSkill(e.target.value)}
              placeholder="e.g. PyTorch, AWS, Docker, Spark..."
              className="flex-1 px-4 py-2.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <button
              onClick={() => runSimulation(hypotheticalSkill)}
              disabled={simulating}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 hover:from-blue-500 hover:to-teal-400 text-white text-xs font-semibold shadow-lg shadow-blue-500/20 flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              {simulating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Computing Shift...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Simulate Market Impact</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Suggestion Chips */}
        <div>
          <span className="text-[11px] text-slate-400 block mb-2">Quick Candidates:</span>
          <div className="flex flex-wrap gap-2">
            {QUICK_SKILLS.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setHypotheticalSkill(s);
                  runSimulation(s);
                }}
                className={`px-3 py-1 rounded-xl text-xs font-medium border transition ${
                  hypotheticalSkill === s
                    ? 'bg-blue-600/30 border-blue-500 text-blue-200'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Simulation Results */}
      {simulationResult && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          {/* Delta KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <motion.div whileHover={{ y: -4 }} className="p-5 rounded-3xl bg-[#131D33]/90 border border-emerald-500/30 shadow-xl space-y-1">
              <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                Target Role Match Uplift
              </span>
              <div className="text-3xl font-extrabold text-emerald-400 tracking-tight flex items-center space-x-2">
                <TrendingUp className="w-6 h-6 animate-pulse" />
                <span>+{simulationResult.match_increase_pct}%</span>
              </div>
              <p className="text-xs text-slate-400 pt-1">
                From {simulationResult.before_score}% &rarr;{' '}
                <strong className="text-white">{simulationResult.after_score}%</strong>
              </p>
            </motion.div>

            <motion.div whileHover={{ y: -4 }} className="p-5 rounded-3xl bg-[#131D33]/90 border border-teal-500/30 shadow-xl space-y-1">
              <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                Newly Unlocked Postings
              </span>
              <div className="text-3xl font-extrabold text-teal-400 tracking-tight flex items-center space-x-2">
                <Briefcase className="w-6 h-6" />
                <span>+{simulationResult.unlocked_jobs_count} Jobs</span>
              </div>
              <p className="text-xs text-slate-400 pt-1">
                Expanded qualified pool across indexed employers
              </p>
            </motion.div>

            <motion.div whileHover={{ y: -4 }} className="p-5 rounded-3xl bg-[#131D33]/90 border border-blue-500/30 shadow-xl space-y-1">
              <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                Estimated Salary Premium
              </span>
              <div className="text-3xl font-extrabold text-blue-400 tracking-tight flex items-center space-x-2">
                <DollarSign className="w-6 h-6" />
                <span>+${Math.round(simulationResult.salary_uplift_usd || 14500).toLocaleString()}</span>
              </div>
              <p className="text-xs text-slate-400 pt-1">Annualized compensation increment</p>
            </motion.div>
          </div>

          {/* Action to permanently commit skill */}
          <motion.div whileHover={{ scale: 1.01 }} className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/40 to-slate-900 border border-blue-500/30 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-white">
                Learn this competency? Add "{hypotheticalSkill}" to your active profile
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Permanently update your skill inventory to recompute all recommendations and gap analyses.
              </p>
            </div>
            <button
              onClick={() => {
                addSkill(hypotheticalSkill);
                alert(`Added ${hypotheticalSkill} to your active user skills!`);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition"
            >
              Add to Active Profile
            </button>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
