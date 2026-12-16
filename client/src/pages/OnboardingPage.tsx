import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles, ArrowRight, ArrowLeft, Plus, Trash2, CheckCircle2, LogOut } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { InputField, BadgePill } from '@/components/ui/Primitives';
import { LocationFields } from '@/components/forms/LocationFields';
import { Combobox } from '@/components/forms/Combobox';
import { BRANCH_OPTIONS, COLLEGE_OPTIONS, DEGREE_OPTIONS } from '@/lib/academicOptions';
import { useCareerTitles } from '@/hooks/useCareerTitles';
import { useAppStore } from '@/store/useAppStore';
import { api, extractErrorMessage } from '@/lib/api';
import { validateLocation } from '@/lib/indiaLocations';
import { UserSkill } from '@/types';

const STEPS = [
  { title: 'Education & Location', hint: 'Tell us where you study and live.' },
  { title: 'Career Goal', hint: 'Tell us the role and salary you want.' },
  { title: 'Skills', hint: 'Add the skills you have now.' },
];

const WORK_MODES = ['On-site', 'Hybrid', 'Remote', 'Hybrid / Remote'];

export const OnboardingPage: React.FC = () => {
  const { user, setUser, logout } = useAppStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(Math.min(3, Math.max(1, user?.onboardingStep || 1)));
  const [name, setName] = useState(user?.name || '');
  // One academic institution field: colleges are affiliated to universities, asking twice was confusing.
  const [college, setCollege] = useState(user?.college || user?.university || '');
  const [degree, setDegree] = useState(user?.degree || '');
  const [branch, setBranch] = useState(user?.branch || '');
  const [graduationYear, setGraduationYear] = useState(user?.graduationYear ? String(user.graduationYear) : '');
  const [state, setState] = useState(user?.state || '');
  const [city, setCity] = useState(user?.city || '');

  const [targetRole, setTargetRole] = useState(user?.preferences?.targetRole || '');
  const [targetSalaryLPA, setTargetSalaryLPA] = useState(
    user?.preferences?.targetSalaryLPA ? String(user.preferences.targetSalaryLPA) : ''
  );
  const [timelineMonths, setTimelineMonths] = useState(
    user?.preferences?.timelineMonths ? String(user.preferences.timelineMonths) : ''
  );
  const [workMode, setWorkMode] = useState(user?.preferences?.workMode || '');

  const [skills, setSkills] = useState<UserSkill[]>(user?.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState(60);
  const [interestsText, setInterestsText] = useState((user?.interests || []).join(', '));

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const careerTitles = useCareerTitles();

  useEffect(() => {
    if (user?.profileCompleted) navigate('/dashboard', { replace: true });
  }, [user?.profileCompleted, navigate]);

  if (!user) return null;

  const buildData = () => ({
    name: name.trim(),
    college: college.trim(),
    // Kept for older profiles / ATS output; the form now asks for one institution only.
    university: user?.university || '',
    degree: degree.trim(),
    branch: branch.trim(),
    graduationYear: graduationYear ? Number(graduationYear) : undefined,
    state: state.trim(),
    city: city.trim(),
    skills,
    interests: interestsText.split(',').map((i) => i.trim()).filter(Boolean),
    preferences: {
      targetRole: targetRole.trim(),
      targetSalaryLPA: targetSalaryLPA ? Number(targetSalaryLPA) : undefined,
      timelineMonths: timelineMonths ? Number(timelineMonths) : undefined,
      workMode,
    },
  });

  const stepErrors = (which: number): string[] => {
    const missing: string[] = [];
    if (which === 1) {
      if (name.trim().length < 2) missing.push('Full name');
      if (!college.trim()) missing.push('College');
      if (!degree.trim()) missing.push('Degree');
      if (!branch.trim()) missing.push('Branch');
      const year = Number(graduationYear);
      if (!Number.isInteger(year) || year < 2015 || year > 2040) missing.push('Graduation year (2015 to 2040)');
    }
    if (which === 2) {
      if (!targetRole.trim()) missing.push('Target career role');
      if (!(Number(targetSalaryLPA) > 0)) missing.push('Target salary (LPA)');
      if (!(Number(timelineMonths) > 0)) missing.push('Target timeline (months)');
      if (!workMode) missing.push('Work mode');
    }
    if (which === 3) {
      if (skills.length === 0) missing.push('At least one skill');
    }
    return missing;
  };

  const save = async (nextStep: number, complete: boolean) => {
    setErrorMsg('');
    const missing = stepErrors(step);
    if (missing.length > 0) {
      setErrorMsg(`Please fill: ${missing.join(', ')}.`);
      return;
    }
    if (step === 1) {
      // Guarantees the city really belongs to the selected state.
      const locationIssue = validateLocation(state, city);
      if (locationIssue) {
        setErrorMsg(locationIssue);
        return;
      }
    }
    setSaving(true);
    try {
      const { data } = await api.put('/user/onboarding', {
        step: nextStep,
        complete,
        data: buildData(),
      });
      setUser(data.user);
      if (complete) {
        navigate('/dashboard', { replace: true });
      } else {
        setStep(nextStep);
      }
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    const clean = newSkill.trim();
    if (!clean) return;
    if (skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setNewSkill('');
      return;
    }
    setSkills([...skills, { name: clean, level: newSkillLevel, category: 'Technical' }]);
    setNewSkill('');
  };

  return (
    <div className="min-h-screen px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-2xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 -rotate-3 items-center justify-center rounded-[12px] border-[2.5px] border-[#1B1433] bg-[#FFCB3D] shadow-[3px_3px_0_#1B1433]">
              <Sparkles className="h-5 w-5 text-[#1B1433]" />
            </div>
            <div className="leading-none">
              <span className="font-display text-[21px] font-extrabold tracking-[-0.04em] text-[#1B1433]">TalentTrail</span>
              <span className="mt-1 block font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#4B2BD6]">
                Profile Setup
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              queryClient.clear();
              navigate('/auth');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1B1433] bg-white px-3 py-1.5 text-xs font-bold text-[#1B1433] shadow-[2px_2px_0_#1B1433] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>

        <GlassCard className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {STEPS.map((s, i) => (
              <BadgePill key={s.title} tone={i + 1 === step ? 'violet' : i + 1 < step ? 'emerald' : 'slate'}>
                {i + 1 < step ? <CheckCircle2 className="h-3 w-3" /> : `${i + 1}.`} {s.title}
              </BadgePill>
            ))}
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold">
              Hi {name.split(' ')[0] || 'there'}, set up your profile
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {STEPS[step - 1].hint} Your answers are saved to your account. If you sign out, you continue from this step.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-[#E8364B]/40 bg-[#E8364B]/15 light:bg-red-50 px-3.5 py-2.5 text-xs text-[#B4223A] light:text-red-700">
              {errorMsg}
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <InputField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
              <Combobox label="College / University" value={college} onChange={setCollege} options={COLLEGE_OPTIONS} placeholder="Search or type your college" />
              <Combobox label="Degree" value={degree} onChange={setDegree} options={DEGREE_OPTIONS} placeholder="Choose or type your degree" />
              <Combobox label="Branch / Specialisation" value={branch} onChange={setBranch} options={BRANCH_OPTIONS} placeholder="Choose or type your branch" />
              <InputField label="Graduation Year" type="number" min={2015} max={2040} value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="e.g. 2027" />
              <LocationFields
                className="sm:col-span-2"
                stateValue={state}
                cityValue={city}
                onChange={({ state: nextState, city: nextCity }) => {
                  setState(nextState);
                  setCity(nextCity);
                }}
              />
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <Combobox
                  label="Target Career Role"
                  value={targetRole}
                  onChange={setTargetRole}
                  options={careerTitles}
                  placeholder="Search or type a role"
                />
              </div>
              <InputField label="Target Salary (LPA)" type="number" min={1} value={targetSalaryLPA} onChange={(e) => setTargetSalaryLPA(e.target.value)} placeholder="e.g. 8" />
              <InputField label="Target Timeline (months)" type="number" min={1} value={timelineMonths} onChange={(e) => setTimelineMonths(e.target.value)} placeholder="e.g. 12" />
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Work Mode</label>
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                  className="select-control w-full rounded-[14px] px-3.5 py-2.5 text-sm"
                >
                  <option value="">Select work mode</option>
                  {WORK_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border-2 border-[#1B1433]/10 p-3">
                <div className="flex gap-2">
                  <input
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                    placeholder="Skill name, e.g. Python, SQL, Figma"
                    aria-label="Skill name"
                    className="field-control flex-1 rounded-xl px-3 py-2 text-sm"
                  />
                  <MagneticButton size="sm" type="button" onClick={addSkill}>
                    <Plus className="h-4 w-4" /> Add
                  </MagneticButton>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="skill-level" className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                      How good are you at it?
                    </label>
                    <span className="rounded-full border-2 border-[#1B1433] bg-[#FFCB3D] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1B1433]">
                      {newSkillLevel}%
                    </span>
                  </div>
                  <input
                    id="skill-level"
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                    className="skill-range w-full"
                    style={{
                      background: `linear-gradient(to right, #6C47FF ${((newSkillLevel - 10) / 90) * 100}%, #FFFFFF ${((newSkillLevel - 10) / 90) * 100}%)`,
                    }}
                    aria-label="Skill level percentage"
                  />
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    10% = just started, 100% = job-ready. This sets the level for the skill you add.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {skills.length === 0 && (
                  <span className="text-xs text-slate-400">No skills added yet. Add at least one.</span>
                )}
                {skills.map((s, idx) => (
                  <div key={`${s.name}-${idx}`} className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs">
                    <span>{s.name}</span>
                    <span className="font-mono text-[#4B2BD6]">{s.level}%</span>
                    <button
                      type="button"
                      onClick={() => setSkills(skills.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-[#E8364B] cursor-pointer"
                      aria-label={`Remove ${s.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <InputField
                label="Interests (optional, comma-separated)"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="e.g. AI, Web Development, Design"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 1 ? (
              <MagneticButton size="sm" variant="ghost" type="button" onClick={() => setStep(step - 1)} disabled={saving}>
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </MagneticButton>
            ) : (
              <span />
            )}
            {step < 3 ? (
              <MagneticButton type="button" onClick={() => save(step + 1, false)} disabled={saving}>
                {saving ? 'Saving...' : 'Save and Next'} <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            ) : (
              <MagneticButton type="button" onClick={() => save(3, true)} disabled={saving}>
                {saving ? 'Saving...' : 'Finish Setup'} <CheckCircle2 className="h-4 w-4" />
              </MagneticButton>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

