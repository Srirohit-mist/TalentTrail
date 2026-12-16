import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  Briefcase,
  MapPin,
  DollarSign,
  Building2,
  Bookmark,
  BookmarkCheck,
  Globe,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { getJobsList } from '../services/api';
import { useUser } from '../context/UserContext';

const formatSalary = (min, max, currency = 'INR') => {
  if (!min) return 'Competitive';
  if (currency === 'INR' || min > 100000) {
    const minL = (min / 100000).toFixed(1);
    const maxL = ((max || min) / 100000).toFixed(1);
    return `₹${minL}L - ₹${maxL}L / yr`;
  }
  return `$${Math.round(min / 1000)}k - $${Math.round((max || min) / 1000)}k / yr`;
};

export default function JobExplorerPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [loading, setLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  // Filters
  const [search, setSearch] = useState(initialSearch);
  const [location, setLocation] = useState('');
  const [role, setRole] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);

  const { userProfile, toggleSaveJob } = useUser();

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const params = {
        skip: (page - 1) * pageSize,
        limit: pageSize,
      };
      if (search) params.search = search;
      if (location) params.location = location;
      if (role) params.role = role;
      if (remoteOnly) params.remote_only = true;

      const res = await getJobsList(params);
      setJobs(res.items || res.jobs || []);
      setTotal(res.total || res.total_jobs || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [page, location, role, remoteOnly]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchJobs();
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <span>Job Market Explorer</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              {total.toLocaleString()} Active Openings
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Browse, filter, and inspect verified opportunities with normalized salaries and required skill profiles.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-[#131D33]/90 border border-[#1F2E4D] shadow-lg space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by role title, company name, or technology..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-900/80 border border-slate-700/80 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-2"
          >
            <span>Search Postings</span>
          </button>
        </form>

        {/* Quick Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800 text-xs">
          <div className="flex items-center space-x-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 font-medium">Filter by:</span>
          </div>

          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="">All Standardized Roles</option>
            <option value="Data Scientist">Data Scientist</option>
            <option value="Machine Learning Engineer">Machine Learning Engineer</option>
            <option value="Data Analyst">Data Analyst</option>
            <option value="Software Engineer">Software Engineer</option>
            <option value="Data Engineer">Data Engineer</option>
            <option value="AI Researcher">AI Researcher</option>
          </select>

          <select
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="">All Locations</option>
            <option value="San Francisco, CA">San Francisco, CA</option>
            <option value="New York, NY">New York, NY</option>
            <option value="Seattle, WA">Seattle, WA</option>
            <option value="Austin, TX">Austin, TX</option>
            <option value="Boston, MA">Boston, MA</option>
            <option value="London, UK">London, UK</option>
            <option value="Bangalore, India">Bangalore, India</option>
            <option value="Toronto, Canada">Toronto, Canada</option>
          </select>

          <label className="flex items-center space-x-2 cursor-pointer ml-auto text-slate-300">
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => {
                setRemoteOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded bg-slate-900 border-slate-700 text-blue-500 focus:ring-0"
            />
            <span className="flex items-center space-x-1">
              <Globe className="w-3.5 h-3.5 text-teal-400" />
              <span>Remote Only</span>
            </span>
          </label>
        </div>
      </div>

      {/* Job Cards Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs text-slate-400">Querying market opportunities...</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-[#131D33]/60 border border-[#1F2E4D]">
          <Briefcase className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-white">No job openings found</h3>
          <p className="text-xs text-slate-400 mt-1">Try clearing filters or adjusting your search term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs.map((job) => {
            const isSaved = userProfile.savedJobIds.includes(job.job_id);
            const skillsList = Array.isArray(job.skills)
              ? job.skills
              : (job.skills ? String(job.skills).split(',').map((s) => s.trim()).filter(Boolean) : []);

            return (
              <div
                key={job.job_id}
                className="p-5 rounded-2xl bg-[#131D33]/80 border border-[#1F2E4D] hover:border-blue-500/40 hover:shadow-xl transition-all duration-200 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                      {job.industry || 'Tech'}
                    </span>
                    <button
                      onClick={() => toggleSaveJob(job.job_id)}
                      className={`p-1.5 rounded-lg border transition ${
                        isSaved
                          ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                      title={isSaved ? 'Job saved' : 'Save job'}
                    >
                      {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-blue-300 transition line-clamp-1">
                    {job.job_title}
                  </h3>

                  <div className="flex items-center space-x-2 text-xs text-slate-400 mt-1">
                    <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="font-medium text-slate-300 truncate">{job.company}</span>
                  </div>

                  <div className="flex items-center space-x-3 text-xs text-slate-400 mt-2">
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span className="truncate">{job.location}</span>
                    </span>
                    {job.remote_status && (
                      <span className="px-1.5 py-0.2 rounded bg-teal-950/60 border border-teal-500/30 text-[10px] text-teal-400 font-semibold">
                        Remote
                      </span>
                    )}
                  </div>

                  {job.salary_min && (
                    <div className="mt-3 flex items-center space-x-1.5 text-xs font-semibold text-emerald-400">
                      <span>{formatSalary(job.salary_min, job.salary_max, job.currency)}</span>
                    </div>
                  )}

                  {/* Skills tags */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {skillsList.slice(0, 4).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-medium text-slate-300"
                      >
                        {skill}
                      </span>
                    ))}
                    {skillsList.length > 4 && (
                      <span className="px-1.5 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-500 font-medium">
                        +{skillsList.length - 4}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    Exp: <strong className="text-slate-300">{job.experience || 'All levels'}</strong>
                  </span>
                  <button
                    onClick={() => setSelectedJob(job)}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center space-x-1"
                  >
                    <span>View Details</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      <div className="flex items-center justify-between pt-4 border-t border-[#1F2E4D]">
        <div className="text-xs text-slate-400">
          Page <span className="font-semibold text-slate-200">{page}</span> of{' '}
          <span className="font-semibold text-slate-200">{totalPages}</span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-xl border border-slate-800 bg-[#131D33] text-xs font-semibold text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition flex items-center space-x-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-xl border border-slate-800 bg-[#131D33] text-xs font-semibold text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition flex items-center space-x-1"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Job Details Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-2xl w-full rounded-3xl bg-[#131D33] border border-[#1F2E4D] shadow-2xl p-6 md:p-8 space-y-5 animate-in fade-in duration-200">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  {selectedJob.industry || 'Technology'}
                </span>
                <h2 className="text-xl font-bold text-white mt-1.5">{selectedJob.job_title}</h2>
                <p className="text-sm text-slate-300">{selectedJob.company} • {selectedJob.location}</p>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 block">Salary Range</span>
                <span className="font-bold text-emerald-400">
                  {formatSalary(selectedJob.salary_min, selectedJob.salary_max, selectedJob.currency)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Experience</span>
                <span className="font-bold text-slate-200">{selectedJob.experience || 'Entry / Mid'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Work Model</span>
                <span className="font-bold text-teal-400">
                  {selectedJob.remote_status ? 'Remote Available' : 'On-site'}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Required Technical Skills
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {(Array.isArray(selectedJob.skills)
                  ? selectedJob.skills
                  : (selectedJob.skills ? String(selectedJob.skills).split(',').map((s) => s.trim()).filter(Boolean) : [])
                ).map((s, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-xl bg-blue-950/40 border border-blue-500/30 text-xs font-medium text-blue-200"
                  >
                    {s}
                  </span>
                ))}
                {(!selectedJob.skills || (Array.isArray(selectedJob.skills) && selectedJob.skills.length === 0)) && (
                  <span className="text-xs text-slate-500">No specific skills listed</span>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Role Description & Overview
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/40 p-4 rounded-xl border border-slate-800/80">
                {selectedJob.job_description ||
                  `Join ${selectedJob.company} as a ${selectedJob.job_title}. This position involves leveraging modern data technologies, designing scalable analytical pipelines, and collaborating with cross-functional engineering teams.`}
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  toggleSaveJob(selectedJob.job_id);
                  setSelectedJob(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                {userProfile.savedJobIds.includes(selectedJob.job_id) ? 'Saved' : 'Save to Profile'}
              </button>
              <button
                onClick={() => {
                  navigate('/copilot');
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-xs font-semibold text-white shadow-md shadow-cyan-500/20 flex items-center space-x-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Draft AI Cover Letter</span>
              </button>
              <button
                onClick={() => setSelectedJob(null)}
                className="px-5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
