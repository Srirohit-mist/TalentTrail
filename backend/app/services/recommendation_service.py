"""
TalentTrail Recommendation & Career Intelligence Service
"""

import pandas as pd
from typing import Dict, Any, List, Optional
from collections import Counter
from backend.app.services.dataset_service import dataset_service
from src.recommendation import CareerRecommender, evaluate_recommendation_ranking
from src.explainability import explain_recommendation_fit
from src.career_simulator import simulate_skill_impact
from src.skill_gap import analyze_role_skill_gap
from src.missed_opportunities import detect_missed_opportunities
from src.learning_roi import calculate_learning_roi

_recommender: Optional[CareerRecommender] = None


def get_indexed_recommender() -> CareerRecommender:
    global _recommender
    df = dataset_service.get_df()
    if _recommender is None or len(_recommender.df_jobs or []) != len(df):
        _recommender = CareerRecommender(max_features=250)
        _recommender.index_jobs(df)
    return _recommender


def recommend_careers_service(skills: List[str], experience_years: float = 2.0,
                              preferred_role: Optional[str] = None,
                              preferred_location: Optional[str] = None,
                              top_n: int = 8) -> List[Dict[str, Any]]:
    rec = get_indexed_recommender()
    raw_recs = rec.recommend_for_profile(
        user_skills=skills,
        user_experience=experience_years,
        preferred_role=preferred_role,
        preferred_location=preferred_location,
        top_n=top_n
    )

    out = []
    for r in raw_recs:
        explanation = explain_recommendation_fit(
            job_title=r["job_title"],
            matching_skills=r["matching_skills"],
            missing_skills=r["missing_skills"],
            coverage_pct=r["skill_coverage_pct"],
            experience_fit=r["composite_score"]
        )
        out.append({
            **r,
            "explanation": explanation
        })
    return out


def compare_careers_service(roles: List[str]) -> Dict[str, Any]:
    df = dataset_service.get_df()
    role_col = "standard_role" if "standard_role" in df.columns else "job_title"

    compared = []
    role_skills_map = {}

    for role_name in roles[:3]:
        r_df = df[df[role_col].str.lower() == role_name.lower()]
        if r_df.empty:
            r_df = df[df[role_col].str.lower().str.contains(role_name.lower())]

        count = len(r_df)
        avg_sal = float(r_df["salary_avg_usd"].dropna().mean()) if r_df["salary_avg_usd"].notna().any() else 0.0
        avg_exp = float(r_df["experience_years"].dropna().mean()) if not r_df.empty else 0.0
        rem_pct = round(((r_df["is_remote"] == True).sum() / max(1, count)) * 100, 1)

        counter = Counter()
        for lst in r_df["skill_list"]:
            if isinstance(lst, list):
                counter.update(lst)
        top_s = [s for s, _ in counter.most_common(8)]
        role_skills_map[role_name] = set(top_s)

        compared.append({
            "role": role_name,
            "job_count": count,
            "avg_salary_usd": round(avg_sal, 0),
            "avg_experience": round(avg_exp, 1),
            "remote_pct": rem_pct,
            "top_skills": top_s
        })

    # Find common and differentiating skills
    if role_skills_map:
        sets = list(role_skills_map.values())
        common = list(set.intersection(*sets)) if len(sets) > 1 else list(sets[0])
        diff = {r: list(role_skills_map[r] - set(common)) for r in role_skills_map}
    else:
        common = []
        diff = {}

    return {
        "compared_roles": compared,
        "common_skills": common,
        "differentiating_skills": diff
    }


def simulate_career_service(base_skills: List[str], hypothetical_skills: List[str],
                            threshold: float = 50.0) -> Dict[str, Any]:
    df = dataset_service.get_df()
    return simulate_skill_impact(
        df=df,
        base_skills=base_skills,
        hypothetical_skills=hypothetical_skills,
        match_threshold_pct=threshold
    )


def skill_gap_service(target_role: str, user_skills: List[str]) -> Dict[str, Any]:
    df = dataset_service.get_df()
    return analyze_role_skill_gap(df, target_role, user_skills)


def missed_opportunities_service(user_skills: List[str], preferred_role: str,
                                  experience: float = 2.0) -> Dict[str, Any]:
    df = dataset_service.get_df()
    return detect_missed_opportunities(df, user_skills, preferred_role, experience, top_n=5)


def learning_roi_service(current_skills: List[str], target_role: str,
                         skills_to_learn: List[str], hours: float) -> Dict[str, Any]:
    df = dataset_service.get_df()
    return calculate_learning_roi(df, current_skills, target_role, skills_to_learn, hours)
