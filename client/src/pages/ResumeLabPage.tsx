import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { jsPDF } from 'jspdf';
import { FileText, Upload, Download, CheckCircle2, AlertTriangle, ShieldCheck, ShieldAlert, Loader2, Info } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill, CircularRing } from '@/components/ui/Primitives';
import { useAppStore } from '@/store/useAppStore';
import { api, extractErrorMessage } from '@/lib/api';
import { ResumeRecord } from '@/types';

interface RequiredDetail {
  field: string;
  why: string;
  example: string;
  priority?: string;
}

interface ImproveResult {
  improvedText: string;
  beforeScore: number;
  afterScore: number;
  targetScore: number;
  reachedTarget: boolean;
  analysis: ResumeRecord;
  gapsTo90: { area: string; points: number; action: string }[];
  missingInputs: RequiredDetail[];
  requiredDetails: RequiredDetail[];
  resume: ResumeRecord;
}

export const ResumeLabPage: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: resumesData } = useQuery({
    queryKey: ['user-resumes', user?._id],
    queryFn: async () => (await api.get('/user/resumes')).data as { resumes: ResumeRecord[] },
    enabled: Boolean(user),
  });

  const latest = resumesData?.resumes?.[0];

  // Build the starting text ONLY from the signed-in user's saved profile data.
  const profileText = () => {
    if (!user) return '';
    const lines: string[] = [];
    const contact = [user.email, [user.city, user.state].filter(Boolean).join(', ')].filter(Boolean).join(' | ');
    lines.push(user.name || '');
    lines.push([user.degree, user.branch].filter(Boolean).join(' in ') + (user.college ? ` — ${user.college}` : ''));
    if (contact) lines.push(contact);
    if ((user.skills || []).length) lines.push(`Skills: ${user.skills.map((s) => s.name).join(', ')}`);
    if (user.headline) lines.push(`Summary: ${user.headline}`);
    return lines.filter(Boolean).join('\n');
  };

  const [resumeText, setResumeText] = useState('');
  const [textTouched, setTextTouched] = useState(false);
  const [targetRole, setTargetRole] = useState(user?.preferences?.targetRole || '');
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [improving, setImproving] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewAnalysis, setPreviewAnalysis] = useState<ResumeRecord | null>(null);
  const [savedResume, setSavedResume] = useState<ResumeRecord | null>(null);
  const [improveResult, setImproveResult] = useState<ImproveResult | null>(null);
  const [liveUpdatedAt, setLiveUpdatedAt] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const reqSeq = useRef(0);

  // Fill once from real data: last analysed resume text, or the user's profile.
  useEffect(() => {
    if (textTouched) return;
    if (latest?.rawText) setResumeText(latest.rawText);
    else if (user) setResumeText(profileText());
    if (!targetRole && user?.preferences?.targetRole) setTargetRole(user.preferences.targetRole);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest?._id, user?._id]);

  // If the user has no target role saved anywhere, fall back to the first career track title.
  useEffect(() => {
    if (targetRole) return;
    api
      .get('/careers?limit=1')
      .then(({ data }) => {
        const first = data?.careers?.[0]?.title;
        if (first) setTargetRole(first);
      })
      .catch(() => undefined);
  }, [targetRole]);

  // Real-time ATS preview: same server engine as the saved audit, debounced while typing.
  const runPreview = useCallback(
    async (text: string, role: string, uploadFile: File | null) => {
      if (!role || (!text.trim() && !uploadFile)) {
        setPreviewAnalysis(null);
        return;
      }
      const seq = ++reqSeq.current;
      setPreviewLoading(true);
      try {
        let data: { analysis: ResumeRecord; rawText?: string };
        if (uploadFile) {
          const fd = new FormData();
          fd.append('targetRole', role);
          fd.append('resumeText', text);
          fd.append('resume', uploadFile);
          data = (await api.post('/user/resume/preview', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })).data;
        } else {
          data = (await api.post('/user/resume/preview', { targetRole: role, resumeText: text })).data;
        }
        if (seq !== reqSeq.current) return;
        setPreviewAnalysis(data.analysis);
        setLiveUpdatedAt(new Date().toLocaleTimeString('en-IN'));
        // For an uploaded PDF, show the parsed text in the editor.
        if (uploadFile && data.rawText && data.rawText.trim()) {
          setResumeText(data.rawText);
          setTextTouched(true);
          setFile(null);
          setFileName(uploadFile.name);
        }
      } catch {
        if (seq === reqSeq.current) setPreviewAnalysis(null);
      } finally {
        if (seq === reqSeq.current) setPreviewLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!targetRole) return;
    if (!file && !resumeText.trim()) return;
    const handle = setTimeout(() => {
      runPreview(resumeText, targetRole, file);
    }, file ? 50 : 800);
    return () => clearTimeout(handle);
  }, [resumeText, targetRole, file, runPreview]);

  const analyzeAndSave = async () => {
    setSaving(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('targetRole', targetRole);
      formData.append('resumeText', resumeText);
      if (file) formData.append('resume', file);
      const { data } = await api.post('/user/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      });
      setSavedResume(data.resume);
      if (data.resume?.rawText) {
        setResumeText(data.resume.rawText);
        setTextTouched(true);
      }
      if (data.analysis) setPreviewAnalysis(data.analysis);
      queryClient.invalidateQueries({ queryKey: ['user-resumes'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-live'] });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const downloadImprovedPdf = async () => {
    setImproving(true);
    setError('');
    try {
      const { data } = (await api.post('/user/resume/improve', { targetRole, resumeText })) as { data: ImproveResult };
      setImproveResult(data);
      setSavedResume(data.resume);
      setPreviewAnalysis(data.analysis);
      queryClient.invalidateQueries({ queryKey: ['user-resumes'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-center'] });

      // Build the PDF from the real improved text (single column, clean headings, no graphics).
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 48;
      const maxWidth = pageWidth - margin * 2;
      let y = margin;
      const lines = data.improvedText.split(/\r?\n/);
      for (const raw of lines) {
        const line = raw.trim();
        if (!line) {
          y += 8;
          continue;
        }
        const isHeading = /^[A-Z &/]+$/.test(line) && line.length <= 40 && line === line.toUpperCase();
        doc.setFont('helvetica', isHeading ? 'bold' : 'normal');
        doc.setFontSize(isHeading ? 12 : 10);
        const wrapped: string[] = doc.splitTextToSize(line, maxWidth);
        for (const w of wrapped) {
          if (y > pageHeight - margin) {
            doc.addPage();
            y = margin;
          }
          doc.text(w, margin, y);
          y += isHeading ? 16 : 13;
        }
        if (isHeading) y += 4;
      }
      doc.save(`${(user?.name || 'talenttrail-india').replace(/\s+/g, '-').toLowerCase()}-ats-resume.pdf`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setImproving(false);
    }
  };

  const shown: (Partial<ResumeRecord> & { atsScore?: number }) | null =
    improveResult?.analysis || savedResume || previewAnalysis;
  const isLiveOnly = !savedResume && !improveResult && Boolean(previewAnalysis);
  const hasScore = Boolean(shown && typeof shown.atsScore === 'number' && (resumeText.trim() || file));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="pink">Resume Lab</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">ATS Resume Audit & PDF Studio</h1>
          <p className="text-sm text-slate-400">
            The score comes from 6 checks on your real resume text and the required skills of your chosen role. It updates live as you type.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <MagneticButton variant="secondary" onClick={downloadImprovedPdf} disabled={improving || !resumeText.trim()}>
            {improving ? <Loader2 className="h-4 w-4 animate-spin text-[#4B2BD6]" /> : <Download className="h-4 w-4 text-[#4B2BD6]" />}
            {improving ? 'Building...' : 'Download Improved PDF'}
          </MagneticButton>
          <MagneticButton onClick={analyzeAndSave} disabled={saving || !resumeText.trim()}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save This Audit'}
          </MagneticButton>
        </div>
      </div>

      {error && <div className="rounded-xl border border-[#E8364B]/40 bg-[#E8364B]/15 px-4 py-3 text-xs text-[#B4223A]">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#FF5EA8]" /> Resume Upload & Editor
            </h2>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400">Target Role</label>
              <input
                value={targetRole}
                onChange={(e) => {
                  setTargetRole(e.target.value);
                  setImproveResult(null);
                }}
                placeholder="e.g. Data Analyst"
                className="field-control rounded-xl px-3 py-1.5 text-xs w-40"
              />
            </div>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#6C47FF]/50 bg-[#FFCB3D]/5 p-5 text-center hover:bg-[#FFE27A]/10 transition">
            <Upload className="h-6 w-6 text-[#4B2BD6] mb-2" />
            <span className="text-xs font-semibold">{file ? file.name : fileName ? `Loaded: ${fileName}` : 'Upload Resume (PDF / TXT)'}</span>
            <span className="text-[11px] text-slate-400 mt-0.5">Text is read from the file and scored right away</span>
            <input
              type="file"
              accept=".pdf,.txt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setFile(f);
                setImproveResult(null);
                setSavedResume(null);
              }}
            />
          </label>

          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">
              {previewLoading ? (
                <span className="inline-flex items-center gap-1 text-[#4B2BD6]">
                  <Loader2 className="h-3 w-3 animate-spin" /> Re-scoring live...
                </span>
              ) : liveUpdatedAt ? (
                `Live score updated at ${liveUpdatedAt}`
              ) : (
                'Paste your resume or upload a PDF'
              )}
            </span>
            <span className="font-mono text-slate-500">{resumeText.split(/\s+/).filter(Boolean).length} words</span>
          </div>

          <textarea
            ref={textareaRef}
            rows={14}
            value={resumeText}
            onChange={(e) => {
              setResumeText(e.target.value);
              setTextTouched(true);
              setImproveResult(null);
            }}
            placeholder="Paste your full resume text here. Include Summary, Skills, Projects, Education, Experience and Certifications."
            className="field-control w-full rounded-xl p-3.5 text-xs font-mono"
          />
        </GlassCard>

        <div className="lg:col-span-6 space-y-5">
          {!hasScore && (
            <GlassCard className="text-sm text-slate-400">
              Upload a PDF or paste your resume. The ATS score appears here in real time.
            </GlassCard>
          )}

          {hasScore && shown && (
            <>
              {isLiveOnly && (
                <div className="flex items-center gap-2 rounded-xl border border-[#6C47FF]/30 bg-[#6C47FF]/10 px-3.5 py-2.5 text-xs text-[#4B2BD6]">
                  <Info className="h-4 w-4 shrink-0" />
                  Live preview for “{shown.targetRole}”. Click “Save This Audit” to store it in your history.
                </div>
              )}

              <GlassCard className="flex flex-col sm:flex-row items-center justify-between gap-6">
                <CircularRing value={shown.atsScore || 0} size={114} label="ATS Score" color="#1FA97A" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-xs uppercase tracking-wider text-slate-400">Resume Strength</div>
                    <BadgePill tone={(shown.dataSufficiency || 'Low') === 'High' ? 'emerald' : (shown.dataSufficiency || 'Low') === 'Medium' ? 'amber' : 'pink'}>
                      Data: {shown.dataSufficiency || 'Low'}
                    </BadgePill>
                  </div>
                  <div className="font-display text-2xl font-bold aurora-gradient-text">{shown.resumeStrength}</div>
                  <div className="text-xs text-slate-400">Audited for {shown.targetRole}</div>
                  <div
                    className={`mt-2 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                      shown.domainMatch
                        ? 'border-[#1FA97A]/40 bg-[#1FA97A]/10 text-[#0E7C57]'
                        : 'border-[#E8364B]/40 bg-[#E8364B]/10 text-[#B4223A]'
                    }`}
                  >
                    {shown.domainMatch ? <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" /> : <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />}
                    <span>{shown.domainNote}</span>
                  </div>
                </div>
              </GlassCard>

              {/* Score breakdown */}
              {shown.breakdown && shown.breakdown.length > 0 && (
                <GlassCard className="space-y-3">
                  <h3 className="font-display text-base font-semibold">How this score is built (100 points)</h3>
                  {shown.breakdown.map((b) => (
                    <div key={b.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{b.label}</span>
                        <span className="font-mono text-[#4B2BD6]">{b.score} / {b.max}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, (b.score / b.max) * 100)}%`, background: b.score / b.max >= 0.8 ? '#1FA97A' : b.score / b.max >= 0.5 ? '#FFCB3D' : '#FF5EA8' }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400">{b.detail}</div>
                    </div>
                  ))}
                </GlassCard>
              )}

              {/* Improve result: score before/after + what is missing */}
              {improveResult && (
                <GlassCard className="space-y-3 border-2 border-[#6C47FF]/40">
                  <h3 className="font-display text-base font-semibold">Improved Resume Result</h3>
                  <div className="flex items-center gap-3 text-sm">
                    <BadgePill tone="pink">{improveResult.beforeScore} before</BadgePill>
                    <span className="text-slate-400">→</span>
                    <BadgePill tone={improveResult.reachedTarget ? 'emerald' : 'amber'}>{improveResult.afterScore} after</BadgePill>
                    <span className="text-xs text-slate-400">Target: {improveResult.targetScore}+</span>
                  </div>
                  {improveResult.reachedTarget ? (
                    <p className="text-xs text-slate-300">
                      Your improved resume reaches {improveResult.afterScore}/100. It was built only from your real profile, resume and saved projects.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs text-slate-300">
                        Your improved resume scores {improveResult.afterScore}/100. It is below {improveResult.targetScore} because some real details are missing.
                        The PDF was built with everything we have. You got {improveResult.afterScore} points from your current info. Add the details below to move higher.
                      </p>
                      {improveResult.gapsTo90.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-xs font-semibold text-[#8F5300]">Points still available</div>
                          {improveResult.gapsTo90.map((g, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                              <span className="font-mono text-[#4B2BD6] shrink-0">+{g.points}</span>
                              <span><b>{g.area}:</b> {g.action}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </GlassCard>
              )}

              {/* Details to ask the user for */}
              {((improveResult?.requiredDetails?.length || 0) > 0 || (!improveResult && (shown.requiredDetails?.length || 0) > 0)) && (
                <GlassCard className="space-y-3">
                  <h3 className="font-display text-base font-semibold flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#FF7B47]" />
                    {improveResult ? 'Details needed to score higher' : 'Details to add for a better score'}
                  </h3>
                  {(improveResult ? improveResult.requiredDetails : shown.requiredDetails || []).map((d, i) => (
                    <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs space-y-1">
                      <div className="font-semibold text-[#4B2BD6]">{d.field}</div>
                      <div className="text-slate-300">{d.why}</div>
                      <div className="text-[11px] text-slate-400">Example: {d.example}</div>
                    </div>
                  ))}
                  <p className="text-[11px] text-slate-400">
                    Add these to your resume text on the left, or save them in your Profile, then run the check again. The live score updates as you edit.
                  </p>
                </GlassCard>
              )}

              {/* Missing keywords */}
              {(shown.missingKeywords?.length || 0) > 0 && (
                <GlassCard>
                  <div className="text-xs font-semibold text-[#FF7B47] mb-1.5 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" /> Missing Keywords for {shown.targetRole}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {shown.missingKeywords?.map((kw) => <BadgePill key={kw} tone="pink">{kw}</BadgePill>)}
                  </div>
                </GlassCard>
              )}

              <GlassCard className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-semibold text-[#4B2BD6] mb-1.5">Extracted Skills</div>
                  <div className="flex flex-wrap gap-1">
                    {(shown.extractedSkills || []).length ? (
                      shown.extractedSkills?.map((s) => <BadgePill key={s} tone="cyan">{s}</BadgePill>)
                    ) : (
                      <span className="text-slate-400">None found in the text</span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-[#B0246A] mb-1.5">Extracted Education</div>
                  {(shown.extractedEducation || []).length ? (
                    shown.extractedEducation?.map((ed, i) => <div key={i} className="text-slate-300">• {ed}</div>)
                  ) : (
                    <span className="text-slate-400">None found</span>
                  )}
                </div>
                <div>
                  <div className="font-semibold text-[#1FA97A] mb-1.5">Extracted Projects</div>
                  {(shown.extractedProjects || []).length ? (
                    shown.extractedProjects?.map((pr, i) => <div key={i} className="text-slate-300">• {pr}</div>)
                  ) : (
                    <span className="text-slate-400">None found</span>
                  )}
                </div>
                <div>
                  <div className="font-semibold text-[#8F5300] mb-1.5">Extracted Experience</div>
                  {(shown.extractedExperience || []).length ? (
                    shown.extractedExperience?.map((ex, i) => <div key={i} className="text-slate-300">• {ex}</div>)
                  ) : (
                    <span className="text-slate-400">None found</span>
                  )}
                </div>
              </GlassCard>

              {(shown.suggestions?.length || 0) > 0 && (
                <GlassCard className="space-y-2.5">
                  <h3 className="font-display text-base font-semibold">What to Fix Next</h3>
                  {shown.suggestions?.map((s, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-[#4B2BD6] shrink-0 mt-0.5" /> {s}
                    </div>
                  ))}
                </GlassCard>
              )}
            </>
          )}
        </div>
      </div>

      {/* Stored Resume Audit History */}
      {(resumesData?.resumes?.length || 0) > 0 && (
        <GlassCard className="space-y-3">
          <h2 className="font-display text-lg font-semibold">Saved Resume Audit History ({resumesData?.resumes?.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {resumesData?.resumes.map((r) => (
              <div
                key={r._id}
                onClick={() => {
                  setSavedResume(r);
                  setImproveResult(null);
                  if (r.rawText) {
                    setResumeText(r.rawText);
                    setTextTouched(true);
                  }
                  if (r.targetRole) setTargetRole(r.targetRole);
                }}
                className={`rounded-xl border p-3.5 text-xs cursor-pointer flex items-center justify-between ${
                  savedResume?._id === r._id ? 'border-[#6C47FF] bg-[#6C47FF]/10' : 'border-white/10 bg-white/5 hover:border-[#6C47FF]/50'
                }`}
              >
                <div>
                  <div className="font-semibold">{r.fileName}</div>
                  <div className="text-slate-400">{r.targetRole} • {new Date(r.createdAt).toLocaleDateString('en-IN')}</div>
                </div>
                <BadgePill tone="emerald">{r.atsScore}%</BadgePill>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
};
