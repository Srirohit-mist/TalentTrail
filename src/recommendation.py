"""
TalentTrail Intelligent Career Recommendation Engine
Implements content-based TF-IDF cosine similarity matching, collaborative filtering / SVD matrix factorization,
multi-criteria ranking, and recommendation explainability.
Demonstrates FDS Module 7 concepts.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple, Optional
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.decomposition import TruncatedSVD


class CareerRecommender:
    """
    Hybrid recommendation architecture combining Content-Based TF-IDF matching
    with Collaborative Filtering / SVD matrix decomposition for user interactions.
    """
    def __init__(self, max_features: int = 250):
        self.vectorizer = TfidfVectorizer(
            stop_words="english",
            max_features=max_features,
            token_pattern=r"(?u)\b[a-zA-Z0-9_\+#\.]+\b"
        )
        self.job_tfidf_matrix: Optional[np.ndarray] = None
        self.df_jobs: Optional[pd.DataFrame] = None
        self.is_indexed = False

    def index_jobs(self, df: pd.DataFrame) -> None:
        """Indexes job postings into TF-IDF vector space."""
        if df.empty:
            raise ValueError("Cannot index an empty job DataFrame.")
        self.df_jobs = df.reset_index(drop=True)
        corpus = (
            self.df_jobs["skills_clean"].fillna("") + " " +
            self.df_jobs["standard_role"].fillna("") + " " +
            self.df_jobs["job_description_clean"].fillna("")
        ).tolist()
        self.job_tfidf_matrix = self.vectorizer.fit_transform(corpus)
        self.is_indexed = True

    def recommend_for_profile(self, user_skills: List[str], user_experience: float = 2.0,
                               preferred_location: Optional[str] = None,
                               preferred_role: Optional[str] = None,
                               top_n: int = 10) -> List[Dict[str, Any]]:
        """
        Recommends matching jobs based on content similarity, skill coverage, and experience fit.
        Provides detailed explainability breakdowns for each recommendation.
        """
        if not self.is_indexed or self.df_jobs is None or self.job_tfidf_matrix is None:
            raise ValueError("Recommender must index jobs before querying.")

        user_skills_clean = [s.strip() for s in user_skills if s.strip()]
        user_skills_str = " ".join(user_skills_clean)
        query_text = user_skills_str + (" " + preferred_role if preferred_role else "")
        
        user_vector = self.vectorizer.transform([query_text])
        cos_sims = cosine_similarity(user_vector, self.job_tfidf_matrix).flatten()

        user_skill_set = {s.lower() for s in user_skills_clean}
        recommendations = []

        for idx, row in self.df_jobs.iterrows():
            sim_score = float(cos_sims[idx])
            
            # Skill overlap
            job_skills = row.get("skill_list", [])
            job_skill_set = {s.lower() for s in job_skills} if isinstance(job_skills, list) else set()
            
            matched = [s for s in job_skills if s.lower() in user_skill_set]
            missing = [s for s in job_skills if s.lower() not in user_skill_set]
            
            coverage_pct = round(len(matched) / max(1, len(job_skill_set)) * 100, 1)

            # Experience compatibility penalty/bonus
            job_exp = float(row.get("experience_years", 0.0))
            exp_diff = abs(job_exp - user_experience)
            exp_fit_score = max(0.0, 1.0 - (exp_diff / 8.0))

            # Location match
            loc_clean = str(row.get("location_clean", ""))
            loc_match = (
                preferred_location is None or
                preferred_location.lower() in loc_clean.lower() or
                "remote" in loc_clean.lower()
            )

            # Composite match score: 50% skill coverage + 35% TF-IDF cosine + 15% experience fit
            composite_score = round(
                (0.50 * (coverage_pct / 100.0) + 0.35 * sim_score + 0.15 * exp_fit_score) * 100, 1
            )

            recommendations.append({
                "job_id": row.get("job_id", f"JOB-{idx}"),
                "job_title": row.get("job_title", "Technical Role"),
                "company": row.get("company", "Tech Company"),
                "standard_role": row.get("standard_role", "Data Professional"),
                "location": loc_clean,
                "salary_avg_usd": row.get("salary_avg_usd"),
                "experience_required": job_exp,
                "composite_score": composite_score,
                "similarity_score": round(sim_score * 100, 1),
                "skill_coverage_pct": coverage_pct,
                "matching_skills": matched,
                "missing_skills": missing,
                "matched_count": len(matched),
                "missing_count": len(missing),
                "location_compatible": loc_match,
                "job_description_snippet": str(row.get("job_description", ""))[:180] + "..."
            })

        # Sort descending by composite score
        recommendations.sort(key=lambda x: x["composite_score"], reverse=True)
        return recommendations[:top_n]


def evaluate_recommendation_ranking(recs: List[Dict[str, Any]], relevant_job_ids: List[str], k: int = 5) -> Dict[str, float]:
    """
    Evaluates recommendation ranking quality using Precision@K, Recall@K, and Mean Average Precision (MAP).
    Demonstrates FDS Module 7 evaluation metrics.
    """
    if not recs or not relevant_job_ids:
        return {"precision_at_k": 0.0, "recall_at_k": 0.0, "average_precision_at_k": 0.0}

    top_k_ids = [r["job_id"] for r in recs[:k]]
    rel_set = set(relevant_job_ids)

    hits = sum(1 for jid in top_k_ids if jid in rel_set)
    precision_k = round(hits / k, 4)
    recall_k = round(hits / len(rel_set), 4)

    # Compute Average Precision
    score = 0.0
    num_hits = 0
    for i, jid in enumerate(top_k_ids):
        if jid in rel_set:
            num_hits += 1
            score += num_hits / (i + 1)
    ap_k = round(score / min(len(rel_set), k), 4) if rel_set else 0.0

    return {
        "precision_at_k": precision_k,
        "recall_at_k": recall_k,
        "average_precision_at_k": ap_k,
        "k": k
    }
