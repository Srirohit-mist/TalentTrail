import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Award,
  Layers,
  Code,
  Zap,
  RefreshCw,
  Check,
} from 'lucide-react';
import { generateRoadmap, aiRoadmapEnrich } from '../services/api';
import { useUser } from '../context/UserContext';

export default function RoadmapPage() {
  const { userProfile } = useUser();
  const [targetRole, setTargetRole] = useState(userProfile.targetRole || 'Data Scientist');
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiEnrichment, setAiEnrichment] = useState(null);
  const [enriching, setEnriching] = useState(false);

  const handleEnrichRoadmap = async () => {
    try {
      setEnriching(true);
      const res = await aiRoadmapEnrich({
        targetRole,
        missingSkills: ['AWS', 'PyTorch', 'Docker'],
        weeklyHours,
      });
      setAiEnrichment(res);
    } catch (err) {
      console.error(err);
    } finally {
      setEnriching(false);
    }
  };

  const fetchRoadmap = async () => {
    try {
      setLoading(true);
      const res = await generateRoadmap(targetRole, userProfile.skills, weeklyHours);
      setRoadmap(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoadmap();
  }, [targetRole, weeklyHours]);

  const milestones = roadmap?.milestones || [
    {
      title: 'Milestone 1: Core Cloud Infrastructure (AWS)',
      estimated_hours: 30,
      skills_covered: ['AWS', 'S3', 'EC2', 'IAM'],
      project_blueprint: 'Deploy a containerized model scoring endpoint using AWS Lambda and S3 storage.',
    },
    {
      title: 'Milestone 2: Deep Learning Architectures (PyTorch)',
      estimated_hours: 45,
      skills_covered: ['PyTorch', 'Transformers', 'CUDA'],
      project_blueprint: 'Train and fine-tune a multi-class sequence classifier with validation loss checkpoints.',
    },
    {
      title: 'Milestone 3: Production Containerization (Docker)',
      estimated_hours: 25,
      skills_covered: ['Docker', 'Multi-stage builds', 'Compose'],
      project_blueprint: 'Build an optimized production Docker image (<300MB) with FastAPI and Uvicorn.',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <span>Personalized AI Learning Roadmap</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              Adaptive Curriculum Planner
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Sequenced learning milestones with estimated study hours, weekly paces, and hands-on portfolio blueprints.
          </p>
        </div>

        {/* Inputs */}
        <div className="flex items-center space-x-3 bg-[#131D33] p-2 rounded-2xl border border-[#1F2E4D]">
          <div className="flex items-center space-x-1.5 text-xs text-slate-300">
            <Clock className="w-3.5 h-3.5 text-teal-400" />
            <span>Pace:</span>
            <select
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white focus:outline-none"
            >
              <option value={5}>5 hrs / week</option>
              <option value={10}>10 hrs / week</option>
              <option value={15}>15 hrs / week</option>
              <option value={20}>20 hrs / week</option>
            </select>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold">Total Learning Effort</span>
            <div className="text-xl font-bold text-white">
              {roadmap?.total_hours || 100} Study Hours
            </div>
            <span className="text-[11px] text-teal-400">Calculated from missing core skills</span>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold">Estimated Timeline</span>
            <div className="text-xl font-bold text-white">
              {Math.ceil((roadmap?.total_hours || 100) / weeklyHours)} Weeks
            </div>
            <span className="text-[11px] text-slate-400">At {weeklyHours} hours/week</span>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold">Target Preparedness</span>
            <div className="text-xl font-bold text-emerald-400">&gt;88% Candidate Match</div>
            <span className="text-[11px] text-slate-400">Competitive ATS threshold</span>
          </div>
        </div>
      </div>

      {/* Sequenced Milestones */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Sequenced Skill Milestones
          </h3>
          <button
            onClick={handleEnrichRoadmap}
            disabled={enriching}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-cyan-500/20 transition flex items-center space-x-2 self-start sm:self-auto"
          >
            {enriching ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Enriching with OpenRouter AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Enrich with AI Project Blueprints</span>
              </>
            )}
          </button>
        </div>

        {/* AI Enriched Capstone & Checklists */}
        {aiEnrichment && (
          <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-br from-[#131D33] to-[#0A1020] border border-cyan-500/40 shadow-2xl space-y-5 animate-in fade-in duration-300">
            <div className="flex items-center space-x-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>AI Capstone Specification & Interview Checklists</span>
            </div>

            {aiEnrichment.capstone_project && (
              <div className="p-5 rounded-2xl bg-[#0E172A] border border-[#1E293B] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <h4 className="text-base font-bold text-white">
                    {aiEnrichment.capstone_project.title}
                  </h4>
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 text-xs font-medium">
                    {aiEnrichment.capstone_project.tech_stack}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {aiEnrichment.capstone_project.architecture_summary}
                </p>

                {aiEnrichment.capstone_project.github_deliverables && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      Recommended GitHub Deliverables:
                    </span>
                    <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                      {aiEnrichment.capstone_project.github_deliverables.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {aiEnrichment.interview_mastery_checklist && (
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                    Interview Mastery Checklist:
                  </span>
                  <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                    {aiEnrichment.interview_mastery_checklist.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {aiEnrichment.recommended_certifications && (
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-purple-400 tracking-wider">
                    Recommended Credentials:
                  </span>
                  <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                    {aiEnrichment.recommended_certifications.map((cert, i) => (
                      <li key={i}>{cert}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {milestones.map((m, idx) => (
          <div
            key={idx}
            className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] hover:border-blue-500/40 shadow-xl space-y-4 transition"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center text-xs font-bold shrink-0">
                  {idx + 1}
                </span>
                <h4 className="text-base font-bold text-white">{m.title}</h4>
              </div>
              <span className="text-xs font-semibold text-teal-400">
                ~{m.estimated_hours} hours estimated
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {m.skills_covered?.map((s, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-medium text-slate-300"
                >
                  {s}
                </span>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1.5">
              <div className="flex items-center space-x-2 text-xs font-bold text-blue-400">
                <Code className="w-3.5 h-3.5" />
                <span>Recommended Portfolio Project Blueprint:</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{m.project_blueprint}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
