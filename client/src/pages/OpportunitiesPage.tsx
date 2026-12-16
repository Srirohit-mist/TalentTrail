import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, MapPin, Search, Globe, Building2, BookOpen, CheckCircle2, ExternalLink } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { OpportunityItem } from '@/types';
import { useAppStore } from '@/store/useAppStore';

const CATEGORIES = ['All', 'Internships', 'Jobs', 'Hackathon', 'Scholarship', 'Government Program', 'Competition'];

export const OpportunitiesPage: React.FC = () => {
  const { user, fetchMe } = useAppStore();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');
  const [role, setRole] = useState('');
  const [skill, setSkill] = useState('');
  const [company, setCompany] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['india-opportunities', category, location, role, skill, company, remoteOnly],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (location) params.set('location', location);
      if (role) params.set('role', role);
      if (skill) params.set('skill', skill);
      if (company) params.set('company', company);
      if (remoteOnly) params.set('remote', 'true');
      return (await api.get(`/opportunities?${params.toString()}`)).data as {
        items: OpportunityItem[];
        applications: { _id: string; title: string; organization: string; targetType: string; source: string; status: string; notes?: string }[];
      };
    },
  });

  const { data: coursesData } = useQuery({
    queryKey: ['india-courses'],
    queryFn: async () => (await api.get('/opportunities/courses')).data,
  });

  const applyOrUpdate = async (item: OpportunityItem, status: string) => {
    if (!user) return;
    await api.post('/opportunities/apply', {
      targetId: item._id,
      targetType: item.targetType,
      title: item.title,
      organization: item.organization,
      source: item.source,
      status,
    });
    queryClient.invalidateQueries({ queryKey: ['india-opportunities'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
  };

  const updateAppDetails = async (appId: string, status: string, notes?: string) => {
    await api.patch(`/opportunities/applications/${appId}`, { status, ...(notes !== undefined ? { notes } : {}) });
    queryClient.invalidateQueries({ queryKey: ['india-opportunities'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-live'] });
  };

  const completeCourse = async (id: string) => {
    if (!user) return;
    await api.post(`/opportunities/courses/${id}/complete`);
    await fetchMe();
    queryClient.invalidateQueries({ queryKey: ['india-courses'] });
    queryClient.invalidateQueries({ queryKey: ['analytics-center'] });
  };

  return (
    <div className="space-y-6">
      <div>
        <BadgePill tone="amber">India Opportunity Hub</BadgePill>
        <h1 className="font-display text-3xl font-bold mt-1">Jobs, Internships, Scholarships & Hackathons</h1>
        <p className="text-sm text-slate-400">
          Curated from Naukri, LinkedIn India, Foundit India, Internshala, AICTE Internships, NSP, Digital India & Startup India.
        </p>
      </div>

      <GlassCard className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                category === c ? 'bg-gradient-to-r from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]' : 'border border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
          <div className="relative">
            <MapPin className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="State / City (Bengaluru)" className="field-control w-full rounded-xl pl-9 pr-3 py-2 text-xs" />
          </div>
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role (AI Engineer)" className="field-control w-full rounded-xl px-3 py-2 text-xs" />
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="Skill (Python, SQL)" className="field-control w-full rounded-xl pl-9 pr-3 py-2 text-xs" />
          </div>
          <div className="relative">
            <Building2 className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company / Org" className="field-control w-full rounded-xl pl-9 pr-3 py-2 text-xs" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} className="h-4 w-4 accent-[#FFCB3D]" />
            <Globe className="h-4 w-4 text-[#4B2BD6]" /> Remote Only
          </label>
        </div>
      </GlassCard>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="glass-card h-44 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(data?.items || []).map((item) => (
            <GlassCard key={item._id} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <BadgePill tone="violet">{item.category}</BadgePill>
                      <BadgePill tone="cyan">{item.source}</BadgePill>
                      {item.remote && <BadgePill tone="emerald">Remote</BadgePill>}
                    </div>
                    <h2 className="font-display text-lg font-bold mt-2">{item.title}</h2>
                    <p className="text-xs text-slate-400">{item.organization} • {item.location} • <span className="text-[#1FA97A] font-semibold">{item.compensation}</span></p>
                  </div>
                  <BadgePill tone="emerald">{item.matchPercent ?? 0}% Match</BadgePill>
                </div>

                <p className="mt-2.5 text-xs text-slate-300">{item.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(item.skills || []).map((s) => <BadgePill key={s} tone="slate">{s}</BadgePill>)}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">Deadline: {item.deadline}</span>
                <div className="flex items-center gap-2">
                  <a href={item.applyUrl} target="_blank" rel="noreferrer" className="text-xs text-[#4B2BD6] hover:underline flex items-center gap-1">
                    Portal <ExternalLink className="h-3 w-3" />
                  </a>
                  {user && (
                    item.application ? (
                      <select
                        value={item.application.status}
                        onChange={(e) => applyOrUpdate(item, e.target.value)}
                        className="select-control rounded-xl border-[#1FA97A]/50 px-2.5 py-1.5 text-xs text-[#0E7C57] light:text-emerald-700"
                      >
                        <option value="Saved">Saved</option>
                        <option value="Applied">Applied</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interviewing">Interviewing</option>
                        <option value="Offer">Offer</option>
                      </select>
                    ) : (
                      <MagneticButton size="sm" onClick={() => applyOrUpdate(item, 'Applied')}>
                        <Briefcase className="h-3.5 w-3.5" /> Track Application
                      </MagneticButton>
                    )
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* My Tracked Applications Pipeline */}
      {user && (data?.applications?.length || 0) > 0 && (
        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">My Tracked Applications ({data?.applications?.length})</h2>
            <BadgePill tone="emerald">Persisted in MongoDB</BadgePill>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data?.applications?.map((app) => (
              <div key={app._id} className="surface-sub rounded-xl p-3.5 text-xs flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <BadgePill tone="violet">{app.targetType}</BadgePill>
                    {app.source && <BadgePill tone="slate">{app.source}</BadgePill>}
                  </div>
                  <div className="font-semibold truncate">{app.title}</div>
                  <div className="text-slate-400 truncate">{app.organization}</div>
                </div>
                <select
                  value={app.status}
                  onChange={(e) => updateAppDetails(app._id, e.target.value)}
                  className="select-control rounded-xl px-2.5 py-1.5 text-xs shrink-0"
                >
                  <option value="Saved">Saved</option>
                  <option value="Applied">Applied</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interviewing">Interviewing</option>
                  <option value="Offer">Offer</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Indian & Global Courses */}
      <div className="space-y-4 pt-4">
        <h2 className="font-display text-2xl font-bold flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[#4B2BD6]" /> Courses (NPTEL, SWAYAM, IIT Courses, Great Learning, Coursera, Udemy)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(coursesData?.courses || []).map((c: { _id: string; title: string; provider: string; durationHours: number; costINR: string; rating: number; url: string; completed?: boolean }) => (
            <GlassCard key={c._id} className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <BadgePill tone="cyan">{c.provider}</BadgePill>
                  <span className="text-xs text-[#8F5300]">★ {c.rating}</span>
                  <span className="text-xs text-[#1FA97A]">{c.costINR}</span>
                </div>
                <div className="font-semibold text-sm">{c.title}</div>
                <div className="text-xs text-slate-400">{c.durationHours} hours</div>
              </div>
              <div className="flex items-center gap-2">
                {c.completed ? (
                  <BadgePill tone="emerald"><CheckCircle2 className="h-3.5 w-3.5" /> Completed</BadgePill>
                ) : (
                  <MagneticButton size="sm" variant="outline" onClick={() => completeCourse(c._id)}>
                    Mark Completed
                  </MagneticButton>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
};
