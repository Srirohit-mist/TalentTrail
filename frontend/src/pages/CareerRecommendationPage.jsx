import React, { useState, useEffect } from 'react';
import {
  Compass,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  DollarSign,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { getCareerRecommendations } from '../services/api';
import { useUser } from '../context/UserContext';
import { Link } from 'react-router-dom';

export default function CareerRecommendationPage() {
  const { userProfile } = useUser();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecs = async () => {
      try {
        setLoading(true);
        const res = await getCareerRecommendations(userProfile.skills);
        setRecommendations(res.recommendations || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecs();
  }, [userProfile.skills]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <span>Intelligent Career Discovery & Recommendations</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              TF-IDF Cosine Similarity
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Personalized role compatibility computed from your active profile competencies ({userProfile.skills.join(', ')}).
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs text-slate-400">Computing vector space cosine affinities...</p>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-[#131D33]/60 border border-[#1F2E4D]">
          <Compass className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-white">No role matches found</h3>
          <p className="text-xs text-slate-400 mt-1">Try adding more skills in the Resume Analyzer.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {recommendations.map((rec, idx) => {
            const matchScore = Math.round(rec.match_score * 100);
            return (
              <div
                key={idx}
                className="p-5 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] hover:border-blue-500/40 hover:shadow-2xl transition duration-200 flex flex-col justify-between"
              >
                <div>
                  {/* Top Match Badge */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                      Rank #{idx + 1}
                    </span>
                    <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                      <Sparkles className="w-3 h-3" />
                      <span>{matchScore}% Match</span>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-white mb-1">{rec.role}</h3>
                  <p className="text-xs text-slate-400 mb-3">{rec.category || 'Data Science & AI'}</p>

                  {/* Matching skills */}
                  <div className="space-y-2 mb-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Transferable Strengths ({rec.matching_skills?.length || 0})
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {rec.matching_skills?.map((s, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-lg bg-teal-950/60 border border-teal-500/30 text-[11px] font-medium text-teal-300"
                        >
                          ✓ {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Missing skills */}
                  {rec.missing_skills && rec.missing_skills.length > 0 && (
                    <div className="space-y-2 mb-4">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Growth Gaps ({rec.missing_skills.length})
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {rec.missing_skills.slice(0, 3).map((s, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-lg bg-rose-950/40 border border-rose-500/30 text-[11px] font-medium text-rose-300"
                          >
                            + {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-400">
                    Est. ${Math.round(rec.estimated_salary || 120000).toLocaleString()}/yr
                  </span>
                  <Link
                    to={`/skill-gap?role=${encodeURIComponent(rec.role)}`}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center space-x-1"
                  >
                    <span>Inspect Gap</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
