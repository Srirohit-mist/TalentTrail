import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, Plus, Trash2, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { BadgePill, InputField } from '@/components/ui/Primitives';
import { api, extractErrorMessage } from '@/lib/api';
import { useChartTheme } from '@/lib/chartTheme';

type AdminTab = 'users' | 'careers' | 'skills' | 'roadmaps' | 'jobs' | 'internships' | 'courses' | 'blogs' | 'reports';

export const AdminPage: React.FC = () => {
  const ct = useChartTheme();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('users');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [titleInput, setTitleInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [extraInput, setExtraInput] = useState('');

  const { data: overview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/admin/overview')).data,
  });

  const { data: listData, isLoading } = useQuery({
    queryKey: ['admin-list', tab],
    queryFn: async () => (await api.get(`/admin/${tab}`)).data,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-list', tab] });
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    try {
      const val = titleInput.trim();
      if (!val) return;
      const slug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      if (tab === 'careers') {
        await api.post('/admin/careers', {
          title: val,
          slug,
          category: secondaryInput || 'Technology',
          overview: `${val} career track in India.`,
          avgSalaryLPA: Number(extraInput) || 12,
          salaryRangeINR: `₹${Math.max(4, (Number(extraInput) || 12) - 4)} - ₹${(Number(extraInput) || 12) + 8} LPA`,
          demandScore: 88,
          growthRate: '+25% YoY',
          futureScope: 'Strong growth across Indian tech hubs.',
        });
      } else if (tab === 'skills') {
        await api.post('/admin/skills', { name: val, category: secondaryInput || 'Technical', demandIndex: Number(extraInput) || 86 });
      } else if (tab === 'roadmaps') {
        await api.post('/admin/roadmaps', {
          careerSlug: slug,
          careerTitle: val,
          category: secondaryInput || 'Engineering',
          summary: extraInput || `India roadmap for ${val}`,
          weeklyPlan: [{ week: 'Week 1', title: 'Core Fundamentals', focus: 'Foundations', tasks: ['Study core concepts'] }],
          monthlyPlan: [{ month: 'Month 1', title: 'Build Prototype', outcome: '1 Project', tasks: ['Deploy prototype'] }],
          sixMonthPlan: [{ phase: 'Months 1-2', milestone: 'Foundation', skills: ['Core'], deliverable: 'Mini-project' }],
          oneYearPlan: [{ quarter: 'Q1', title: 'Core Prep', objective: 'Foundations', outcome: 'Ready' }],
        });
      } else if (tab === 'jobs') {
        await api.post('/admin/jobs', {
          title: val,
          company: secondaryInput || 'Indian Tech Corp',
          source: 'LinkedIn India',
          role: val,
          state: 'Karnataka',
          city: 'Bengaluru',
          location: 'Bengaluru, Karnataka',
          salaryLPA: extraInput || '₹10 - ₹18 LPA',
          applyUrl: 'https://www.linkedin.com/jobs/',
          description: `${val} opening at ${secondaryInput || 'Indian Tech Corp'}.`,
        });
      } else if (tab === 'internships') {
        await api.post('/admin/internships', {
          title: val,
          company: secondaryInput || 'India AI Studio',
          source: 'Internshala',
          role: val,
          state: 'Karnataka',
          city: 'Bengaluru',
          location: 'Bengaluru / Remote',
          stipendINR: extraInput || '₹20,000 / month',
          applyUrl: 'https://internshala.com/',
          description: `${val} internship opportunity.`,
        });
      } else if (tab === 'courses') {
        await api.post('/admin/courses', {
          title: val,
          provider: ['NPTEL', 'SWAYAM', 'IIT Courses', 'Great Learning', 'Coursera', 'Udemy'].includes(secondaryInput) ? secondaryInput : 'NPTEL',
          category: extraInput || 'Artificial Intelligence',
          url: 'https://nptel.ac.in/',
        });
      } else if (tab === 'blogs') {
        await api.post('/admin/blogs', {
          title: val,
          slug,
          category: secondaryInput || 'Indian Tech Careers',
          summary: extraInput || 'Industry insight summary.',
          content: extraInput || 'Detailed career insight article for Indian students.',
        });
      } else if (tab === 'reports') {
        await api.post('/admin/reports', {
          title: val,
          type: 'Data Audit',
          status: secondaryInput || 'Open',
          summary: extraInput || 'Admin audit note.',
        });
      }
      setTitleInput('');
      setSecondaryInput('');
      setExtraInput('');
      setStatusMsg(`Created new ${tab.slice(0, -1)} in MongoDB.`);
      refresh();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    }
  };

  const toggleRole = async (id: string, role: string) => {
    await api.patch(`/admin/users/${id}/role`, { role: role === 'admin' ? 'student' : 'admin' });
    setStatusMsg('Updated user role.');
    refresh();
  };

  const deleteItem = async (id: string) => {
    await api.delete(`/admin/${tab}/${id}`);
    setStatusMsg('Record deleted from MongoDB.');
    refresh();
  };

  const counts = overview?.counts || {};
  const chartStats = [
    { name: 'Users', val: counts.users || 0, color: '#FF5EA8' },
    { name: 'Careers', val: counts.careers || 0, color: '#FFCB3D' },
    { name: 'Skills', val: counts.skills || 0, color: '#1FA97A' },
    { name: 'Roadmaps', val: counts.roadmaps || 0, color: '#FF7B47' },
    { name: 'Jobs', val: counts.jobs || 0, color: '#E08A00' },
    { name: 'Internships', val: counts.internships || 0, color: '#FFCB3D' },
    { name: 'Courses', val: counts.courses || 0, color: '#FF7B47' },
    { name: 'Resumes', val: counts.resumes || 0, color: '#FFCB3D' },
  ];

  const items = listData?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <BadgePill tone="pink"><Shield className="h-3.5 w-3.5" /> Admin Control Center</BadgePill>
        <h1 className="font-display text-3xl font-bold mt-1">Manage Users, Careers, Skills, Roadmaps, Jobs, Internships, Courses, Blogs & Reports</h1>
      </div>

      {/* Platform Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-8">
          <h2 className="font-display text-base font-semibold mb-3">MongoDB Collection Counts</h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartStats}>
                <XAxis dataKey="name" stroke={ct.axisStroke} fontSize={11} />
                <YAxis stroke={ct.axisStroke} fontSize={11} />
                <Tooltip contentStyle={ct.tooltipStyle} />
                <Bar dataKey="val" radius={[6, 6, 0, 0]}>
                  {chartStats.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-4 space-y-2.5">
          <h2 className="font-display text-base font-semibold">Students by Indian State</h2>
          {(overview?.stateDistribution || []).map((st: { state: string; students: number }) => (
            <div key={st.state} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs">
              <span>{st.state}</span>
              <BadgePill tone="cyan">{st.students}</BadgePill>
            </div>
          ))}
        </GlassCard>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['users', 'careers', 'skills', 'roadmaps', 'jobs', 'internships', 'courses', 'blogs', 'reports'] as AdminTab[]).map((t) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              setStatusMsg('');
              setErrorMsg('');
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition cursor-pointer ${
              tab === t ? 'bg-gradient-to-r from-[#FF5EA8] to-[#FFCB3D] text-[#1B1433]' : 'border border-white/10 bg-white/5 text-slate-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {statusMsg && <div className="rounded-xl border border-[#1FA97A]/40 bg-[#1FA97A]/15 px-4 py-2 text-xs text-[#0E7C57]">{statusMsg}</div>}
      {errorMsg && <div className="rounded-xl border border-[#E8364B]/40 bg-[#E8364B]/15 px-4 py-2 text-xs text-[#B4223A]">{errorMsg}</div>}

      {tab !== 'users' && (
        <GlassCard>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <InputField label={`New ${tab.slice(0, -1)} Title/Name`} value={titleInput} onChange={(e) => setTitleInput(e.target.value)} required />
            <InputField label={tab === 'courses' ? 'Provider (NPTEL/SWAYAM)' : 'Category / Company / Status'} value={secondaryInput} onChange={(e) => setSecondaryInput(e.target.value)} />
            <InputField label="Salary / Summary / Details" value={extraInput} onChange={(e) => setExtraInput(e.target.value)} />
            <MagneticButton type="submit" className="w-full"><Plus className="h-4 w-4" /> Create</MagneticButton>
          </form>
        </GlassCard>
      )}

      <GlassCard className="overflow-x-auto">
        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">Loading {tab}...</div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-3 pr-4">Name / Title</th>
                <th className="py-3 pr-4">Details</th>
                <th className="py-3 pr-4">Meta</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {items.map((item: { _id: string; name?: string; title?: string; careerTitle?: string; email?: string; category?: string; company?: string; state?: string; role?: string; salaryLPA?: string; stipendINR?: string; avgSalaryLPA?: number; provider?: string; status?: string }) => (
                <tr key={item._id} className="hover:bg-white/5">
                  <td className="py-3 pr-4 font-semibold">{item.name || item.title || item.careerTitle}</td>
                  <td className="py-3 pr-4 text-slate-400">{item.email || item.company || item.category || item.provider || item.status}</td>
                  <td className="py-3 pr-4">
                    {item.role && <BadgePill tone={item.role === 'admin' ? 'pink' : 'cyan'}>{item.role}</BadgePill>}
                    {item.avgSalaryLPA && <BadgePill tone="emerald">₹{item.avgSalaryLPA} LPA</BadgePill>}
                    {item.salaryLPA && <BadgePill tone="emerald">{item.salaryLPA}</BadgePill>}
                    {item.stipendINR && <BadgePill tone="cyan">{item.stipendINR}</BadgePill>}
                  </td>
                  <td className="py-3 text-right space-x-1">
                    {tab === 'users' && item.role && (
                      <button onClick={() => toggleRole(item._id, item.role!)} className="rounded-lg p-1.5 text-slate-400 hover:bg-[#FFE27A]/20 hover:text-[#4B2BD6]">
                        <RefreshCw className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => deleteItem(item._id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-[#E8364B]/20 hover:text-[#B4223A]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </GlassCard>
    </div>
  );
};
