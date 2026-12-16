import React, { useState, useEffect } from 'react';
import {
  Zap,
  Sparkles,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Compass,
  CheckCircle2,
} from 'lucide-react';
import { getMissedOpportunities } from '../services/api';
import { useUser } from '../context/UserContext';
import { Link } from 'react-router-dom';

export default function OpportunityRadarPage() {
  const { userProfile } = useUser();
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRadar = async () => {
      try {
        setLoading(true);
        const res = await getMissedOpportunities(userProfile.skills);
        setOpportunities(res.missed_roles || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRadar();
  }, [userProfile.skills]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
          <span>Non-Obvious Opportunity Radar</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30">
            Transferable Skill Mining
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Unearth high-compatibility careers that traditional keyword searches overlook due to differing title nomenclature.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs text-slate-400">Scanning adjacent graph clusters for hidden matches...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {opportunities.map((opp, idx) => (
            <div
              key={idx}
              className="p-6 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] hover:border-amber-500/40 shadow-xl space-y-4 flex flex-col justify-between group transition"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Radar Pick #{idx + 1}
                  </span>
                  <span className="text-xs font-bold text-teal-400">
                    {Math.round((opp.similarity || 0.72) * 100)}% Skill Overlap
                  </span>
                </div>

                <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition">
                  {opp.role}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {opp.domain || 'Decision Intelligence & Systems'}
                </p>

                <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 my-3">
                  <span className="text-[10px] text-amber-400 font-bold uppercase block mb-1">
                    Why Candidates Overlook This:
                  </span>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {opp.rationale ||
                      'Job seekers filter strictly for "Data Scientist", yet this role demands identical Python, SQL, and modeling proficiencies.'}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Your Transferable Skills
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(opp.shared_skills || userProfile.skills.slice(0, 3)).map((s, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-lg bg-teal-950/60 border border-teal-500/30 text-[11px] font-medium text-teal-300"
                      >
                        ✓ {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400">
                  Est. ${Math.round(opp.avg_salary || 115000).toLocaleString()}/yr
                </span>
                <Link
                  to={`/jobs?search=${encodeURIComponent(opp.role)}`}
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center space-x-1"
                >
                  <span>Search Postings</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
