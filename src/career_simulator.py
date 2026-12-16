"""
TalentTrail Career Future Simulator (Signature Feature)
Simulates hypothetical skill acquisition scenarios, recalculates eligibility deltas,
and quantifies newly unlocked job markets without altering the user's authentic baseline profile.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List, Set, Tuple
from collections import Counter


def simulate_skill_impact(df: pd.DataFrame, base_skills: List[str],
                          hypothetical_skills: List[str],
                          match_threshold_pct: float = 50.0) -> Dict[str, Any]:
    """
    Evaluates what happens to a candidate's market reach if they acquire hypothetical skills.
    
    Parameters:
    - df: Preprocessed job postings DataFrame.
    - base_skills: Real skills currently possessed.
    - hypothetical_skills: Prospective skills candidate considers learning.
    - match_threshold_pct: Minimum skill coverage % to consider a job a viable match.
    """
    base_set = {s.lower().strip() for s in base_skills if s.strip()}
    hypo_set = {s.lower().strip() for s in hypothetical_skills if s.strip()}
    combined_set = base_set.union(hypo_set)

    total_jobs = len(df)
    if total_jobs == 0:
        return {"error": "Job dataset is empty."}

    # Evaluate matches for both profiles
    base_matches = []
    simulated_matches = []
    role_base_counts = Counter()
    role_sim_counts = Counter()

    for idx, row in df.iterrows():
        job_skills = row.get("skill_list", [])
        if not isinstance(job_skills, list) or len(job_skills) == 0:
            continue

        job_skill_set = {s.lower().strip() for s in job_skills}
        role = row.get("standard_role", "Other Technical")

        # Base coverage
        base_overlap = base_set.intersection(job_skill_set)
        base_cov = (len(base_overlap) / len(job_skill_set)) * 100.0

        # Simulated coverage
        sim_overlap = combined_set.intersection(job_skill_set)
        sim_cov = (len(sim_overlap) / len(job_skill_set)) * 100.0

        if base_cov >= match_threshold_pct:
            base_matches.append(idx)
            role_base_counts[role] += 1

        if sim_cov >= match_threshold_pct:
            simulated_matches.append(idx)
            role_sim_counts[role] += 1

    orig_count = len(base_matches)
    sim_count = len(simulated_matches)
    delta_count = sim_count - orig_count
    pct_increase = round((delta_count / max(1, orig_count)) * 100, 1)

    # Average coverage across all jobs
    avg_base_cov = round(
        np.mean([
            (len(base_set.intersection({s.lower() for s in row.get("skill_list", [])})) / max(1, len(row.get("skill_list", [])))) * 100
            for _, row in df.iterrows()
        ]), 1
    )
    avg_sim_cov = round(
        np.mean([
            (len(combined_set.intersection({s.lower() for s in row.get("skill_list", [])})) / max(1, len(row.get("skill_list", [])))) * 100
            for _, row in df.iterrows()
        ]), 1
    )

    # Newly unlocked roles
    all_roles = set(role_base_counts.keys()).union(set(role_sim_counts.keys()))
    role_deltas = []
    for r in all_roles:
        b_cnt = role_base_counts.get(r, 0)
        s_cnt = role_sim_counts.get(r, 0)
        d_cnt = s_cnt - b_cnt
        if d_cnt > 0 or s_cnt > 0:
            role_deltas.append({
                "role": r,
                "base_matching_jobs": b_cnt,
                "simulated_matching_jobs": s_cnt,
                "gained_jobs": d_cnt,
                "growth_pct": round((d_cnt / max(1, b_cnt)) * 100, 1) if b_cnt > 0 else 100.0
            })

    role_deltas.sort(key=lambda x: x["gained_jobs"], reverse=True)

    # Attribution: which added skill created the most new matches?
    skill_impact_attribution = []
    for h_skill in hypothetical_skills:
        single_hypo_set = base_set.union({h_skill.lower().strip()})
        single_matches = 0
        for idx in range(total_jobs):
            js = df.iloc[idx].get("skill_list", [])
            if not isinstance(js, list) or len(js) == 0:
                continue
            cov = (len(single_hypo_set.intersection({s.lower() for s in js})) / len(js)) * 100.0
            if cov >= match_threshold_pct:
                single_matches += 1
        gain = single_matches - orig_count
        skill_impact_attribution.append({
            "skill": h_skill,
            "isolated_jobs_unlocked": gain
        })

    skill_impact_attribution.sort(key=lambda x: x["isolated_jobs_unlocked"], reverse=True)

    return {
        "base_skills": base_skills,
        "hypothetical_skills": hypothetical_skills,
        "match_threshold_pct": match_threshold_pct,
        "original_matches": orig_count,
        "simulated_matches": sim_count,
        "delta_matches": delta_count,
        "pct_increase": pct_increase,
        "avg_base_coverage_pct": avg_base_cov,
        "avg_sim_coverage_pct": avg_sim_cov,
        "coverage_gain_pct": round(avg_sim_cov - avg_base_cov, 1),
        "role_deltas": role_deltas,
        "skill_attribution": skill_impact_attribution,
        "disclaimer": (
            "Simulation estimates theoretical qualification changes based on matching thresholds. "
            "Skill mastery takes deliberate practice, and employer decisions depend on portfolios, interviews, and experience."
        )
    }
