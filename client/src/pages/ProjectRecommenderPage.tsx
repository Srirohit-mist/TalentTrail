import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lightbulb, Database, Layers, CheckCircle2, Sparkles, Save } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { InputField, BadgePill } from '@/components/ui/Primitives';
import { useAppStore } from '@/store/useAppStore';
import { api } from '@/lib/api';
import { ProjectItem } from '@/types';

export const ProjectRecommenderPage: React.FC = () => {
  const user = useAppStore((s) => s.user);
  const queryClient = useQueryClient();

  const [careerGoal, setCareerGoal] = useState(user?.preferences?.targetRole || 'AI Engineer');
  const [skillsInput, setSkillsInput] = useState((user?.skills || []).map((s) => s.name).join(', ') || 'Python, React.js, MongoDB');
  const [experience, setExperience] = useState('Intermediate');
  const [recommendations, setRecommendations] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedTitle, setSavedTitle] = useState('');

  const { data: projectsData } = useQuery({
    queryKey: ['projects-data'],
    queryFn: async () => (await api.get('/ai/projects')).data as { catalog: ProjectItem[]; saved: ProjectItem[] },
  });

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await api.post(
        '/ai/projects/recommend',
        {
          careerGoal,
          skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
          experience,
        },
        { timeout: 60000 }
      );
      setRecommendations(data.recommendations || []);
    } catch (error) {
      console.error(error);
      setErrorMsg('Unable to generate project recommendations right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const saveProject = async (proj: ProjectItem) => {
    if (!user) return;
    try {
      await api.post('/ai/projects/save', proj);
      setSavedTitle(proj.title);
      queryClient.invalidateQueries({ queryKey: ['projects-data'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
    } catch (error) {
      console.error(error);
      setErrorMsg('Failed to save project.');
    }
  };

  const listToDisplay = recommendations.length ? recommendations : (projectsData?.catalog || []);

  return (
    <div className="space-y-6">
      <div>
        <BadgePill tone="violet">Project Recommender</BadgePill>
        <h1 className="font-display text-3xl font-bold mt-1">Beginner, Intermediate & Advanced Project Blueprints</h1>
        <p className="text-sm text-slate-400">
          Tailored to your career goal, skills, and experience with Features, Tech Stack, Architecture, Database, and Roadmap.
        </p>
      </div>

      <GlassCard>
        <form onSubmit={generate} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <InputField label="Career Goal" value={careerGoal} onChange={(e) => setCareerGoal(e.target.value)} />
          <InputField label="Skills (comma-separated)" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} />
          <div>
            <label className="block text-xs font-medium text-slate-300 light:text-slate-700 mb-1.5">Experience Level</label>
            <select value={experience} onChange={(e) => setExperience(e.target.value)} className="select-control w-full rounded-xl px-3.5 py-2.5 text-sm">
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <MagneticButton type="submit" disabled={loading} className="w-full">
            <Sparkles className="h-4 w-4" /> {loading ? 'Generating...' : 'Recommend Projects'}
          </MagneticButton>
        </form>
      </GlassCard>

      {errorMsg && (
        <div className="rounded-xl border border-[#E8364B]/40 bg-[#E8364B]/15 px-4 py-2.5 text-xs text-[#B4223A]">
          {errorMsg}
        </div>
      )}
      {savedTitle && (
        <div className="rounded-xl border border-[#1FA97A]/40 bg-[#1FA97A]/15 px-4 py-2.5 text-xs text-[#0E7C57]">
          Saved “{savedTitle}” to your MongoDB Projects collection.
        </div>
      )}

      <div className="grid grid-cols-1 gap-5">
        {listToDisplay.map((proj, idx) => (
          <GlassCard key={`${proj.title}-${idx}`} className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <BadgePill tone={proj.difficulty === 'Beginner' ? 'emerald' : proj.difficulty === 'Intermediate' ? 'cyan' : 'pink'}>
                    {proj.difficulty}
                  </BadgePill>
                  <BadgePill tone="violet">{proj.careerGoal}</BadgePill>
                </div>
                <h2 className="font-display text-xl font-bold mt-2 flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-[#E08A00]" /> {proj.title}
                </h2>
              </div>
              {user && (
                <MagneticButton size="sm" variant="secondary" onClick={() => saveProject(proj)}>
                  <Save className="h-4 w-4 text-[#4B2BD6]" /> Save to My Projects
                </MagneticButton>
              )}
            </div>

            <p className="text-sm text-slate-300">{proj.description}</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-1.5">
                <div className="font-semibold text-[#4B2BD6]">Key Features</div>
                {(proj.features || []).map((f, i) => <div key={i}>• {f}</div>)}
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                <div className="font-semibold text-[#B0246A] flex items-center gap-1"><Layers className="h-3.5 w-3.5" /> Tech Stack</div>
                <div className="flex flex-wrap gap-1.5">
                  {(proj.techStack || []).map((t) => <BadgePill key={t} tone="slate">{t}</BadgePill>)}
                </div>
                <div className="pt-1 text-slate-400 flex items-center gap-1"><Database className="h-3.5 w-3.5 text-[#FF7B47]" /> {proj.database}</div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-1.5">
                <div className="font-semibold text-[#1FA97A]">Execution Roadmap</div>
                {(proj.roadmap || []).map((step, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1FA97A] shrink-0 mt-0.5" /> {step}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-black/30 border border-white/10 p-3 font-mono text-xs text-[#4B2BD6]">
              Architecture: {proj.architecture}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
