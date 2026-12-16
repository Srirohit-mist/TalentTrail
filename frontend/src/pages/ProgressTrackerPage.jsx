import React, { useState } from 'react';
import {
  CheckSquare,
  BookmarkCheck,
  Send,
  MessageSquare,
  Award,
  Plus,
  Trash2,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { Link } from 'react-router-dom';

const DEFAULT_APPLICATIONS = [
  { id: 1, role: 'Senior Data Scientist', company: 'Stripe', status: 'Interviewing', date: 'Nov 12, 2026', notes: 'Completed technical take-home on ETL & ML modeling.' },
  { id: 2, role: 'Machine Learning Engineer', company: 'Anthropic', status: 'Applied', date: 'Nov 15, 2026', notes: 'Submitted resume customized for PyTorch & distributed training.' },
  { id: 3, role: 'Data Analyst', company: 'Linear', status: 'Offer', date: 'Nov 08, 2026', notes: 'Received formal offer for Product Analytics team.' },
];

export default function ProgressTrackerPage() {
  const { userProfile } = useUser();
  const [applications, setApplications] = useState(DEFAULT_APPLICATIONS);
  const [newRole, setNewRole] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newStatus, setNewStatus] = useState('Applied');

  const addApplication = (e) => {
    e.preventDefault();
    if (!newRole.trim() || !newCompany.trim()) return;

    setApplications([
      ...applications,
      {
        id: Date.now(),
        role: newRole.trim(),
        company: newCompany.trim(),
        status: newStatus,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        notes: 'Newly tracked role',
      },
    ]);
    setNewRole('');
    setNewCompany('');
  };

  const removeApplication = (id) => {
    setApplications(applications.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
          <span>Application Pipeline & Milestone Tracker</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
            Career Operations
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Monitor your career applications, saved opportunities ({userProfile.savedJobIds.length}), and interview stages.
        </p>
      </div>

      {/* Quick Add Form */}
      <div className="p-5 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-xl">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
          Track New Opportunity
        </h3>
        <form onSubmit={addApplication} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input
            type="text"
            placeholder="Role Title (e.g. Data Scientist)..."
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            placeholder="Company Name (e.g. OpenAI)..."
            value={newCompany}
            onChange={(e) => setNewCompany(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-medium"
          >
            <option value="Saved">Saved</option>
            <option value="Applied">Applied</option>
            <option value="Interviewing">Interviewing</option>
            <option value="Offer">Offer Received</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center justify-center space-x-1 shadow-md shadow-blue-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add to Pipeline</span>
          </button>
        </form>
      </div>

      {/* Applications Table */}
      <div className="rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Active Applications ({applications.length})
          </h3>
          <Link to="/jobs" className="text-xs text-blue-400 hover:text-blue-300 font-medium">
            Browse Jobs &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0E1524] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-5">Role Title</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date Updated</th>
                <th className="py-3 px-4">Interview Notes</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-5 font-bold text-white">{app.role}</td>
                  <td className="py-3 px-4 text-slate-300 font-medium">{app.company}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        app.status === 'Offer'
                          ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                          : app.status === 'Interviewing'
                          ? 'bg-blue-950/60 border-blue-500/40 text-blue-400'
                          : app.status === 'Applied'
                          ? 'bg-amber-950/60 border-amber-500/40 text-amber-400'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      {app.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">{app.date}</td>
                  <td className="py-3 px-4 text-slate-400 max-w-xs truncate">{app.notes}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => removeApplication(app.id)}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 transition"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
