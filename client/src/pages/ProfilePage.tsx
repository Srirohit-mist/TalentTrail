import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Plus, Trash2, CheckCircle2, Award, FolderGit2 } from 'lucide-react';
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
import { CertificateItem, ProjectItem } from '@/types';

export const ProfilePage: React.FC = () => {
  const { user, setUser } = useAppStore();
  const queryClient = useQueryClient();
  const careerTitles = useCareerTitles();

  const [name, setName] = useState(user?.name || '');
  // Single institution field: college and its affiliating university are the same answer for the student.
  const [college, setCollege] = useState(user?.college || user?.university || '');
  const [degree, setDegree] = useState(user?.degree || '');
  const [branch, setBranch] = useState(user?.branch || '');
  const [graduationYear, setGraduationYear] = useState(user?.graduationYear ? String(user.graduationYear) : '');
  const [state, setState] = useState(user?.state || '');
  const [city, setCity] = useState(user?.city || '');
  const [targetRole, setTargetRole] = useState(user?.preferences?.targetRole || '');
  const [skills, setSkills] = useState(user?.skills || []);
  const [interestsText, setInterestsText] = useState((user?.interests || []).join(', '));
  const [achievements, setAchievements] = useState(user?.achievements || []);

  const [newSkill, setNewSkill] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState(75);
  const [certForm, setCertForm] = useState({ title: '', provider: 'NPTEL', issueDate: '2026-10', credentialId: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const { data: bundle } = useQuery({
    queryKey: ['profile-bundle', user?._id],
    queryFn: async () => (await api.get('/user/profile-bundle')).data,
    enabled: Boolean(user),
  });

  const certificates: CertificateItem[] = bundle?.certificates || [];
  const projects: ProjectItem[] = bundle?.projects || [];

  const handleSaveProfile = async () => {
    setMsg('');
    setErr('');
    const locationIssue = validateLocation(state, city);
    if (locationIssue) {
      setErr(locationIssue);
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/user/profile', {
        name,
        college,
        // Preserve any previously saved university instead of wiping it.
        university: user?.university || '',
        degree,
        branch,
        graduationYear: graduationYear ? Number(graduationYear) : undefined,
        state,
        city,
        skills,
        interests: interestsText.split(',').map((i) => i.trim()).filter(Boolean),
        achievements,
        preferences: { ...(user?.preferences || {}), targetRole },
      });
      setUser(data.user);
      setMsg('Profile saved to MongoDB successfully.');
    } catch (e) {
      setErr(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const addCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certForm.title.trim()) return;
    await api.post('/user/certificates', certForm);
    setCertForm({ title: '', provider: 'NPTEL', issueDate: '2026-10', credentialId: '' });
    queryClient.invalidateQueries({ queryKey: ['profile-bundle'] });
  };

  const deleteCertificate = async (id: string) => {
    await api.delete(`/user/certificates/${id}`);
    queryClient.invalidateQueries({ queryKey: ['profile-bundle'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BadgePill tone="violet">Student Academic & Career Profile</BadgePill>
          <h1 className="font-display text-3xl font-bold mt-1">Profile, Skills & Credentials</h1>
          <p className="text-sm text-slate-400">Stored in MongoDB Users & Certificates collections to power personalized intelligence.</p>
        </div>
        <MagneticButton onClick={handleSaveProfile} disabled={saving}>
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile'}
        </MagneticButton>
      </div>

      {msg && <div className="rounded-xl border border-[#1FA97A]/40 bg-[#1FA97A]/15 light:bg-emerald-50 px-4 py-2.5 text-xs text-[#0E7C57] light:text-emerald-800 flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}
      {err && <div className="rounded-xl border border-[#E8364B]/40 bg-[#E8364B]/15 light:bg-red-50 px-4 py-2.5 text-xs text-[#B4223A] light:text-red-700">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          <h2 className="font-display text-lg font-semibold">Education & Location (India)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Combobox label="College / University" value={college} onChange={setCollege} options={COLLEGE_OPTIONS} placeholder="Search or type your college" />
            <Combobox label="Degree" value={degree} onChange={setDegree} options={DEGREE_OPTIONS} placeholder="Choose or type your degree" />
            <Combobox label="Branch / Specialisation" value={branch} onChange={setBranch} options={BRANCH_OPTIONS} placeholder="Choose or type your branch" />
            <InputField label="Graduation Year" type="number" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} />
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
          <Combobox
            label="Target Career Role"
            value={targetRole}
            onChange={setTargetRole}
            options={careerTitles}
            placeholder="Search or type a role"
          />
          <InputField label="Interests (comma-separated)" value={interestsText} onChange={(e) => setInterestsText(e.target.value)} />
        </GlassCard>

        <GlassCard className="space-y-4">
          <h2 className="font-display text-lg font-semibold">Technical & Domain Skills</h2>
          <div className="space-y-3 rounded-xl border-2 border-[#1B1433]/10 p-3">
            <div className="flex gap-2">
              <input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Skill name, e.g. PyTorch, SQL, Docker"
                aria-label="Skill name"
                className="field-control flex-1 rounded-xl px-3 py-2 text-sm"
              />
              <MagneticButton
                size="sm"
                type="button"
                onClick={() => {
                  if (!newSkill.trim()) return;
                  setSkills([...skills, { name: newSkill.trim(), level: newSkillLevel, category: 'Technical' }]);
                  setNewSkill('');
                }}
              >
                <Plus className="h-4 w-4" /> Add
              </MagneticButton>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="profile-skill-level" className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  How good are you at it?
                </label>
                <span className="rounded-full border-2 border-[#1B1433] bg-[#FFCB3D] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1B1433]">
                  {newSkillLevel}%
                </span>
              </div>
              <input
                id="profile-skill-level"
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
            {skills.map((s, idx) => (
              <div key={`${s.name}-${idx}`} className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs">
                <span>{s.name}</span>
                <span className="font-mono text-[#4B2BD6]">{s.level}%</span>
                <button type="button" onClick={() => setSkills(skills.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-[#E8364B]">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-1.5"><Award className="h-4 w-4 text-[#E08A00]" /> Achievements</h3>
              <button
                type="button"
                onClick={() => setAchievements([...achievements, { title: 'New Achievement', issuer: 'AICTE / College', date: '2026', description: '' }])}
                className="text-xs text-[#4B2BD6] hover:underline"
              >
                + Add
              </button>
            </div>
            {achievements.map((a, idx) => (
              <div key={idx} className="rounded-xl bg-white/5 p-3 space-y-1">
                <input
                  value={a.title}
                  onChange={(e) => {
                    const next = [...achievements];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setAchievements(next);
                  }}
                  className="w-full bg-transparent text-xs font-semibold focus:outline-none"
                />
                <input
                  value={a.issuer}
                  onChange={(e) => {
                    const next = [...achievements];
                    next[idx] = { ...next[idx], issuer: e.target.value };
                    setAchievements(next);
                  }}
                  className="w-full bg-transparent text-[11px] text-slate-400 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Certificates & Saved Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          <h2 className="font-display text-lg font-semibold">Certificates (NPTEL / SWAYAM / IIT / Coursera)</h2>
          <form onSubmit={addCertificate} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={certForm.title}
              onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
              placeholder="Certificate Title"
              className="field-control rounded-xl px-3 py-2 text-xs"
              required
            />
            <select
              value={certForm.provider}
              onChange={(e) => setCertForm({ ...certForm, provider: e.target.value })}
              className="select-control rounded-xl px-3 py-2 text-xs"
            >
              <option>NPTEL</option>
              <option>SWAYAM</option>
              <option>IIT Courses</option>
              <option>Great Learning</option>
              <option>Coursera</option>
              <option>Udemy</option>
            </select>
            <MagneticButton size="sm" type="submit"><Plus className="h-3.5 w-3.5" /> Add Cert</MagneticButton>
          </form>

          <div className="space-y-2">
            {certificates.map((c) => (
              <div key={c._id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
                <div>
                  <div className="font-semibold">{c.title}</div>
                  <div className="text-slate-400">{c.provider} • {c.issueDate || 'Verified'}</div>
                </div>
                <button onClick={() => deleteCertificate(c._id)} className="text-slate-400 hover:text-[#E8364B]">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <FolderGit2 className="h-5 w-5 text-[#FF7B47]" /> Saved Projects ({projects.length})
          </h2>
          <div className="space-y-2.5">
            {projects.map((p) => (
              <div key={p._id || p.title} className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs">{p.title}</span>
                  <BadgePill tone="cyan">{p.difficulty}</BadgePill>
                </div>
                <p className="text-[11px] text-slate-400">{p.description}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
