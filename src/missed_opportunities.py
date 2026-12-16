"""
TalentTrail Missed Opportunity Radar Module
Surfaces high-compatibility career paths and titles that candidates overlook
because they focus solely on conventional job titles.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List, Set, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def detect_missed_opportunities(df: pd.DataFrame, user_skills: List[str],
                                preferred_role: str, user_experience: float = 2.0,
                                top_n: int = 6) -> Dict[str, Any]:
    """
    Identifies roles with strong skill alignment where the job title is distinctly different
    from the candidate's preferred title.
    """
    if df.empty or not user_skills:
        return {"overlooked_roles": [], "comparison_data": {}}

    user_skills_clean = [s.strip() for s in user_skills if s.strip()]
    user_skill_set = {s.lower() for s in user_skills_clean}
    pref_role_clean = preferred_role.lower().strip()

    # Filter out jobs that directly match preferred role
    role_col = "standard_role" if "standard_role" in df.columns else "job_title"
    other_jobs = df[~df[role_col].str.lower().str.contains(pref_role_clean)].copy()

    if other_jobs.empty:
        other_jobs = df.copy()

    # Calculate skill overlaps and cosine similarity
    vectorizer = TfidfVectorizer(stop_words="english", max_features=150)
    corpus = other_jobs["skills_clean"].fillna("").tolist()
    tfidf_jobs = vectorizer.fit_transform(corpus)
    user_vec = vectorizer.transform([" ".join(user_skills_clean)])
    cos_sims = cosine_similarity(user_vec, tfidf_jobs).flatten()

    other_jobs["cosine_sim"] = cos_sims

    # Compute set-based metrics
    scores = []
    for idx, row in other_jobs.iterrows():
        j_skills = row.get("skill_list", [])
        j_set = {s.lower() for s in j_skills} if isinstance(j_skills, list) else set()
        matched = [s for s in j_skills if s.lower() in user_skill_set]
        missing = [s for s in j_skills if s.lower() not in user_skill_set]
        cov = (len(matched) / max(1, len(j_set))) * 100.0

        exp = float(row.get("experience_years", 0.0))
        exp_fit = max(0.0, 1.0 - abs(exp - user_experience) / 8.0)

        # Composite match
        composite = (0.50 * (cov / 100.0)) + (0.35 * row["cosine_sim"]) + (0.15 * exp_fit)
        
        scores.append({
            "job_id": row.get("job_id"),
            "job_title": row.get("job_title"),
            "standard_role": row.get("standard_role"),
            "company": row.get("company"),
            "location": row.get("location_clean"),
            "salary_avg_usd": row.get("salary_avg_usd"),
            "experience": exp,
            "matched_skills": matched,
            "missing_skills": missing,
            "skill_coverage_pct": round(cov, 1),
            "composite_score": round(composite * 100, 1)
        })

    scores_df = pd.DataFrame(scores)
    # Group by standard_role to find top alternative categories
    role_group = scores_df.groupby("standard_role").agg(
        avg_composite=("composite_score", "mean"),
        avg_coverage=("skill_coverage_pct", "mean"),
        job_count=("job_id", "count"),
        avg_salary=("salary_avg_usd", "mean")
    ).reset_index()

    # Exclude roles with too low average compatibility (< 30%)
    viable_alternatives = role_group[role_group["avg_coverage"] >= 25.0].sort_values(
        by="avg_composite", ascending=False
    ).head(top_n)

    # Detailed card data for each top overlooked role
    overlooked_cards = []
    for _, r in viable_alternatives.iterrows():
        role_name = r["standard_role"]
        top_job_examples = scores_df[scores_df["standard_role"] == role_name].sort_values(
            by="composite_score", ascending=False
        ).head(3).to_dict("records")

        # Aggregate common matching and missing skills for this role
        all_matched = []
        all_missing = []
        for j in top_job_examples:
            all_matched.extend(j["matched_skills"])
            all_missing.extend(j["missing_skills"])

        from collections import Counter
        top_m = [s for s, _ in Counter(all_matched).most_common(5)]
        top_miss = [s for s, _ in Counter(all_missing).most_common(5)]

        overlooked_cards.append({
            "role_name": role_name,
            "fit_score": round(float(r["avg_composite"]), 1),
            "skill_coverage_pct": round(float(r["avg_coverage"]), 1),
            "available_postings": int(r["job_count"]),
            "avg_salary_usd": round(float(r["avg_salary"]), 0) if pd.notna(r["avg_salary"]) else None,
            "top_matching_skills": top_m,
            "skills_to_bridge": top_miss,
            "sample_jobs": top_job_examples,
            "why_uncovered": (
                f"Your profile strongly satisfies core capabilities in {role_name} "
                f"({round(float(r['avg_coverage']), 1)}% overlap). Many candidates never search for "
                f"'{role_name}' despite having the foundational skills."
            )
        })

    # Side-by-side comparison with preferred role
    pref_df = df[df[role_col].str.lower().str.contains(pref_role_clean)]
    pref_stats = {
        "preferred_role": preferred_role,
        "available_postings": len(pref_df),
        "avg_salary_usd": round(float(pref_df["salary_avg_usd"].dropna().mean()), 0) if "salary_avg_usd" in pref_df.columns and pref_df["salary_avg_usd"].notna().any() else None,
        "avg_experience": round(float(pref_df["experience_years"].dropna().mean()), 1) if "experience_years" in pref_df.columns and pref_df["experience_years"].notna().any() else 0.0
    }

    return {
        "preferred_role_stats": pref_stats,
        "overlooked_roles": overlooked_cards
    }
