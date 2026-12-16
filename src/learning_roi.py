"""
TalentTrail Learning ROI Calculator Module
Quantifies educational effort versus expanded career opportunity access.
Transparently evaluates market accessibility gains without misleading financial promises.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List


def calculate_learning_roi(df: pd.DataFrame, current_skills: List[str], target_role: str,
                           candidate_skills_to_learn: List[str],
                           estimated_learning_hours: float = 60.0,
                           qualification_threshold_pct: float = 50.0) -> Dict[str, Any]:
    """
    Computes comparative market reach gains per unit of estimated educational investment.
    """
    if df.empty:
        return {"error": "Dataset is empty."}

    curr_set = {s.lower().strip() for s in current_skills if s.strip()}
    learn_set = {s.lower().strip() for s in candidate_skills_to_learn if s.strip()}
    augmented_set = curr_set.union(learn_set)

    total_jobs = len(df)
    role_col = "standard_role" if "standard_role" in df.columns else "job_title"

    target_jobs = df[df[role_col].str.lower().str.contains(target_role.lower())]
    if target_jobs.empty:
        target_jobs = df

    # Measure current and projected coverage on target role
    target_coverages_curr = []
    target_coverages_proj = []

    for _, row in target_jobs.iterrows():
        js = row.get("skill_list", [])
        if not isinstance(js, list) or len(js) == 0:
            continue
        j_set = {s.lower() for s in js}
        cov_curr = (len(curr_set.intersection(j_set)) / len(j_set)) * 100.0
        cov_proj = (len(augmented_set.intersection(j_set)) / len(j_set)) * 100.0
        target_coverages_curr.append(cov_curr)
        target_coverages_proj.append(cov_proj)

    avg_cov_curr = round(float(np.mean(target_coverages_curr)), 1) if target_coverages_curr else 0.0
    avg_cov_proj = round(float(np.mean(target_coverages_proj)), 1) if target_coverages_proj else 0.0
    coverage_delta = round(avg_cov_proj - avg_cov_curr, 1)

    # Count eligible jobs across whole market at threshold
    eligible_curr = 0
    eligible_proj = 0
    roles_curr = set()
    roles_proj = set()

    for _, row in df.iterrows():
        js = row.get("skill_list", [])
        if not isinstance(js, list) or len(js) == 0:
            continue
        j_set = {s.lower() for s in js}
        r = row.get(role_col, "Other")
        cov_c = (len(curr_set.intersection(j_set)) / len(j_set)) * 100.0
        cov_p = (len(augmented_set.intersection(j_set)) / len(j_set)) * 100.0

        if cov_c >= qualification_threshold_pct:
            eligible_curr += 1
            roles_curr.add(r)
        if cov_p >= qualification_threshold_pct:
            eligible_proj += 1
            roles_proj.add(r)

    delta_jobs = eligible_proj - eligible_curr
    newly_unlocked_roles = list(roles_proj - roles_curr)

    # Opportunity expansion per 10 study hours
    jobs_per_10h = round((delta_jobs / max(1.0, estimated_learning_hours)) * 10, 2)
    cov_gain_per_10h = round((coverage_delta / max(1.0, estimated_learning_hours)) * 10, 2)

    return {
        "target_role": target_role,
        "current_skills": current_skills,
        "skills_to_learn": candidate_skills_to_learn,
        "estimated_learning_hours": estimated_learning_hours,
        "current_target_coverage_pct": avg_cov_curr,
        "projected_target_coverage_pct": avg_cov_proj,
        "coverage_gain_pct": coverage_delta,
        "market_eligible_jobs_before": eligible_curr,
        "market_eligible_jobs_after": eligible_proj,
        "additional_jobs_unlocked": delta_jobs,
        "percentage_job_pool_expansion": round((delta_jobs / max(1, eligible_curr)) * 100, 1) if eligible_curr > 0 else 100.0,
        "newly_unlocked_roles": newly_unlocked_roles,
        "efficiency_metrics": {
            "jobs_unlocked_per_10_study_hours": jobs_per_10h,
            "target_coverage_gain_per_10_study_hours": cov_gain_per_10h
        },
        "ethical_boundary": (
            "Disclaimer: Education expands theoretical job qualification probability. "
            "Actual hiring outcomes depend on portfolio depth, interview performance, and market conditions. "
            "TalentTrail makes no financial return or employment guarantees."
        )
    }
