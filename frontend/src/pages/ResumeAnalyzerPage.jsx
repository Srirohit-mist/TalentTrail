import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  Sparkles,
  ChevronRight,
  Award,
  Layers,
  ArrowRight,
  Copy,
  Check,
  Zap,
  RefreshCw,
  Download,
} from 'lucide-react';
import { analyzeResume, analyzeResumeText, aiResumeCritique } from '../services/api';
import { useUser } from '../context/UserContext';
import { Link } from 'react-router-dom';

export default function ResumeAnalyzerPage() {
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [rawResumeText, setRawResumeText] = useState('');
  const [newSkillInput, setNewSkillInput] = useState('');
  const [confirmedSkills, setConfirmedSkills] = useState([]);
  const [aiCritique, setAiCritique] = useState(null);
  const [loadingAiCritique, setLoadingAiCritique] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const { userProfile, updateSkills } = useUser();

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleRunAICritique = async () => {
    try {
      setLoadingAiCritique(true);
      const text = rawResumeText || (result?.extracted_text_snippet ? result.extracted_text_snippet : confirmedSkills.join(', '));
      const res = await aiResumeCritique(text, userProfile.targetRole || 'Data Scientist', confirmedSkills);
      setAiCritique(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAiCritique(false);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    try {
      setAnalyzing(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await analyzeResume(formData);
      setResult(res);
      const skills = res.detected_skills || res.extracted_skills || [];
      setConfirmedSkills(skills);
    } catch (err) {
      console.error(err);
      alert('Error parsing resume. Please ensure file is a valid PDF or TXT.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadDemo = async () => {
    try {
      setAnalyzing(true);
      setAiCritique(null);
      const demoText = `ALEX CHEN - Senior AI/ML Engineer
San Francisco, CA | alex.chen@example.com | 6+ years experience
SKILLS: Python, SQL, Machine Learning, PyTorch, TensorFlow, Scikit-learn, Docker, Kubernetes, AWS, Apache Spark, Tableau, Git.
EXPERIENCE: Senior ML Engineer at Quantum AI (2021-Present). Trained recommendation models in PyTorch and deployed microservices on Kubernetes and AWS. Migrated ETL pipelines using Apache Spark and SQL.
EDUCATION: MS in Computer Science, Stanford University.`;

      setRawResumeText(demoText);
      const res = await analyzeResumeText(demoText);
      setResult(res);
      const skills = res.detected_skills || res.extracted_skills || ['Python', 'SQL', 'Machine Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'Docker', 'Kubernetes', 'AWS', 'Tableau'];
      setConfirmedSkills(skills);
    } catch (err) {
      console.error(err);
      const fallbackSkills = ['Python', 'SQL', 'Machine Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'Docker', 'Kubernetes', 'AWS', 'Tableau'];
      setResult({
        completeness_score: 88,
        completeness_rubric: {
          'Technical Skills Breadth': 28,
          'Work Experience Evidence': 20,
          'Academic Credentials': 16,
          'Contact Information': 5,
          'Professional Summary': 5,
          'Project Impact Verbs': 14
        },
        detected_skills: fallbackSkills,
        skill_evidence: {
          'PyTorch': 'Trained recommendation models in PyTorch and deployed microservices on Kubernetes and AWS.',
          'Python': 'Expert proficiency in Python, SQL, and Machine Learning algorithms.',
          'Docker': 'Containerized model inference workloads using Docker and Kubernetes clusters.',
          'AWS': 'Deployed distributed training pipelines across AWS cloud instances.'
        }
      });
      setConfirmedSkills(fallbackSkills);
    } finally {
      setAnalyzing(false);
    }
  };

  const addCustomSkill = () => {
    if (newSkillInput.trim() && !confirmedSkills.includes(newSkillInput.trim())) {
      setConfirmedSkills([...confirmedSkills, newSkillInput.trim()]);
      setNewSkillInput('');
    }
  };

  const removeSkill = (skillToRemove) => {
    setConfirmedSkills(confirmedSkills.filter((s) => s !== skillToRemove));
  };

  const applyToProfile = () => {
    updateSkills(confirmedSkills);
    alert(`Successfully synced ${confirmedSkills.length} verified skills to your career profile!`);
  };

  const handleDownloadReport = () => {
    if (!aiCritique) return;
    const content = `=====================================================
TALENTTRAIL AI EXECUTIVE RESUME AUDIT
Target Role: ${userProfile.targetRole || 'Data Scientist'}
ATS Match Score: ${aiCritique.ats_score || 85} / 100
Date: ${new Date().toLocaleDateString()}
=====================================================

1. EXECUTIVE RECRUITER IMPRESSION
---------------------------------
${aiCritique.executive_summary_critique || 'N/A'}

2. OPTIMIZED EXECUTIVE SUMMARY (COPY-READY)
-------------------------------------------
${aiCritique.recommended_executive_summary || 'N/A'}

3. GOOGLE XYZ FORMULA BULLET TRANSFORMATIONS
--------------------------------------------
${(aiCritique.bullet_rewrites || []).map((b, i) => `[Bullet ${i + 1}]
- ORIGINAL: ${b.original}
- IMPROVED: ${b.improved}
- REASONING: ${b.reasoning}`).join('\n\n')}

4. MISSING CRITICAL ATS KEYWORDS
--------------------------------
${(aiCritique.missing_critical_keywords || []).join(', ')}

5. TOP IDENTIFIED STRENGTHS
---------------------------
${(aiCritique.top_strengths || []).map(s => `• ${s}`).join('\n')}

6. ACTIONABLE NEXT STEPS
------------------------
${(aiCritique.actionable_next_steps || []).map((step, i) => `${i + 1}. ${step}`).join('\n')}
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TalentTrail_Resume_Audit_${(userProfile.targetRole || 'Candidate').replace(/\s+/g, '_')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
          <span>Resume & Skill Intelligence Analyzer</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
            PyMuPDF + NLP
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Upload your CV to extract technical competencies, calculate a 5-dimension completeness rubric, and inspect sentence evidence.
        </p>
      </div>

      {/* Upload Zone */}
      <div className="p-6 md:p-8 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl">
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/60 rounded-2xl p-8 text-center transition bg-slate-900/40 relative">
            <input
              type="file"
              accept=".pdf,.txt,.docx"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center justify-center space-y-3 pointer-events-none">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {file ? file.name : 'Click to upload or drag and drop your resume'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Supported formats: PDF (PyMuPDF parser), TXT, DOCX (Max 10MB)
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleLoadDemo}
                disabled={analyzing}
                className="px-4 py-2 rounded-xl bg-slate-900 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-white text-xs font-semibold shadow-md shadow-cyan-500/10 transition flex items-center space-x-2 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>⚡ Load Demo AI Resume</span>
              </button>
              <span className="text-[11px] text-slate-500 hidden md:inline">
                Test extraction instantly without a PDF file
              </span>
            </div>

            <button
              type="submit"
              disabled={!file || analyzing}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500 hover:from-blue-500 hover:to-teal-400 text-white text-xs font-semibold shadow-lg shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 transition"
            >
              {analyzing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Extracting Skills...</span>
                </>
              ) : (
                <>
                  <span>Extract & Audit Profile</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Analysis Result */}
      {result && (
        <div className="space-y-6">
          {/* Completeness Score & Rubric */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-4 p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl flex flex-col items-center justify-center text-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Completeness Score
              </span>
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-teal-400"
                    strokeDasharray={`${result.completeness_score}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold text-white">
                    {result.completeness_score}
                  </span>
                  <span className="text-[10px] text-teal-400 font-semibold uppercase">
                    / 100
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-3">
                {result.completeness_score >= 80
                  ? 'Strong competitive ATS profile'
                  : 'Actionable improvements identified'}
              </p>
            </div>

            {/* Rubric Breakdown */}
            <div className="md:col-span-8 p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
                ATS Rubric Evaluation
              </h3>
              <div className="space-y-2.5">
                {Object.entries(result.completeness_rubric || result.rubric || {
                  'Technical Skills Breadth': 28,
                  'Work Experience Evidence': 20,
                  'Academic Credentials': 15,
                  'Contact Information': 5,
                  'Professional Summary': 5,
                  'Project Impact Verbs': 11
                }).map(([dim, val], i) => (
                  <div key={i} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-900/50 border border-slate-800">
                    <span className="capitalize text-slate-300 font-medium">{dim.replace('_', ' ')}</span>
                    <span className="font-bold text-teal-400">{val} pts</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Deep AI Executive Audit & ATS Optimizer Card */}
          <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-indigo-950/60 via-[#131D33] to-cyan-950/40 border border-cyan-500/40 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 uppercase tracking-wider flex items-center space-x-1.5 w-max mb-1">
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  <span>OpenRouter AI Intelligence</span>
                </span>
                <h3 className="text-lg font-bold text-white">
                  Deep AI Executive Audit & ATS Optimizer
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Analyze sentence power, re-write weak bullets using the Google XYZ formula, and uncover high-frequency keywords missing from your profile.
                </p>
              </div>

              <button
                onClick={handleRunAICritique}
                disabled={loadingAiCritique}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/30 transition flex items-center space-x-2 shrink-0 disabled:opacity-50"
              >
                {loadingAiCritique ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Evaluating with AI...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>{aiCritique ? 'Re-run Deep AI Audit' : 'Run Deep AI Executive Audit'}</span>
                  </>
                )}
              </button>
            </div>

            {/* AI Critique Results */}
            {aiCritique && (
              <div className="space-y-6 pt-4 border-t border-slate-800 animate-in fade-in duration-300">
                {/* Header Action Bar */}
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                      Executive Audit Results ({aiCritique.source || 'OpenRouter LLM'})
                    </span>
                  </div>
                  <button
                    onClick={handleDownloadReport}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 shadow-sm flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Export Audit (.txt)</span>
                  </button>
                </div>

                {/* Score & Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-[#0E172A] border border-cyan-500/30 flex items-center space-x-4">
                    <div className="text-3xl font-black text-cyan-400">
                      {aiCritique.ats_score || 85}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">AI ATS Match Score</span>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {aiCritique.ats_score >= 80 ? 'Highly competitive for Tier-1 roles' : 'Needs bullet strengthening'}
                      </p>
                    </div>
                  </div>

                  <div className="md:col-span-2 p-4 rounded-2xl bg-[#0E172A] border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Executive Recruiter Impression</span>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {aiCritique.executive_summary_critique}
                    </p>
                  </div>
                </div>

                {/* Recommended Executive Summary */}
                {aiCritique.recommended_executive_summary && (
                  <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                        Optimized Executive Summary for {userProfile.targetRole || 'Data Scientist'}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(aiCritique.recommended_executive_summary);
                          setCopiedSummary(true);
                          setTimeout(() => setCopiedSummary(false), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 flex items-center space-x-1 transition"
                      >
                        {copiedSummary ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed italic font-serif">
                      "{aiCritique.recommended_executive_summary}"
                    </p>
                  </div>
                )}

                {/* Bullet Rewrites (XYZ formula) */}
                {aiCritique.bullet_rewrites && aiCritique.bullet_rewrites.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                      <Award className="w-4 h-4 text-cyan-400" />
                      <span>Google XYZ Formula Bullet Transformations</span>
                    </h4>
                    <div className="space-y-3">
                      {aiCritique.bullet_rewrites.map((b, idx) => (
                        <div key={idx} className="p-4 rounded-2xl bg-[#0E172A] border border-[#1E293B] space-y-2 text-xs">
                          <div className="flex items-start space-x-2 text-rose-300">
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-950/60 text-rose-400 border border-rose-800/40 shrink-0 font-bold">
                              BEFORE
                            </span>
                            <span className="line-through opacity-80">{b.before}</span>
                          </div>
                          <div className="flex items-start space-x-2 text-emerald-300 font-medium">
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 shrink-0 font-bold">
                              AFTER (XYZ)
                            </span>
                            <span>{b.after}</span>
                          </div>
                          {b.reason && (
                            <p className="text-[11px] text-slate-400 italic pl-16">
                              💡 {b.reason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing Keywords */}
                {aiCritique.missing_critical_keywords && aiCritique.missing_critical_keywords.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                      Critical ATS Keywords Missing From Your CV:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {aiCritique.missing_critical_keywords.map((kw, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-amber-950/40 text-amber-300 border border-amber-800/40 text-[11px]"
                        >
                          + {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Editable Skills List */}
          <div className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <span>Confirmed Technical Skills</span>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400">
                    {confirmedSkills.length} extracted
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Review extracted competencies. Add missing skills or remove false positives.
                </p>
              </div>
              <button
                onClick={applyToProfile}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition flex items-center space-x-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save to User Profile</span>
              </button>
            </div>

            {/* Skill tags */}
            <div className="flex flex-wrap gap-2 pt-2">
              {confirmedSkills.map((s, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-xl bg-blue-950/50 border border-blue-500/40 text-xs font-medium text-blue-200 flex items-center space-x-2"
                >
                  <span>{s}</span>
                  <button
                    onClick={() => removeSkill(s)}
                    className="text-blue-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>

            {/* Add skill input */}
            <div className="flex gap-2 pt-3 border-t border-slate-800 max-w-md">
              <input
                type="text"
                placeholder="Add missing skill (e.g. PyTorch, Docker)..."
                value={newSkillInput}
                onChange={(e) => setNewSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomSkill()}
                className="flex-1 px-3 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={addCustomSkill}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Sentence Evidence */}
          {(() => {
            const evidenceList = Array.isArray(result.evidence) && result.evidence.length > 0
              ? result.evidence
              : (result.skill_evidence
                  ? Object.entries(result.skill_evidence).map(([skill, sentence]) => ({ skill, sentence }))
                  : []);
            if (evidenceList.length === 0) return null;
            return (
              <div className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl space-y-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">
                  Sentence Evidence Citations
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {evidenceList.map((ev, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs text-slate-300 flex items-start space-x-3"
                    >
                      <span className="px-2 py-0.5 rounded-md bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 text-[10px] font-bold shrink-0">
                        {ev.skill}
                      </span>
                      <span className="italic text-slate-400">"{ev.sentence}"</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
