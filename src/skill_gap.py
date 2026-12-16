"""
TalentTrail Skill Gap Analysis Module
Analyzes possessed vs missing competencies for target roles based on observed market frequencies,
and computes optimal prioritized learning sequences.
"""

import pandas as pd
from typing import Dict, Any, List, Set
from collections import Counter


def analyze_role_skill_gap(df: pd.DataFrame, target_role: str, user_skills: List[str]) -> Dict[str, Any]:
    """
    Performs data-driven skill gap audit for a target career path.
    Separates high-frequency core skills (> 45% of postings) from optional/elective skills (15-45%).
    """
    role_col = "standard_role" if "standard_role" in df.columns else "job_title"
    role_df = df[df[role_col].str.lower() == target_role.lower()]

    if role_df.empty:
        # Fallback to substring match
        role_df = df[df[role_col].str.lower().str.contains(target_role.lower())]

    total_role_postings = len(role_df)
    if total_role_postings == 0:
        return {
            "target_role": target_role,
            "postings_count": 0,
            "error": f"No job postings found for target role '{target_role}'."
        }

    # Aggregate skill frequencies for this role
    skill_counts = Counter()
    for s_list in role_df["skill_list"]:
        if isinstance(s_list, list):
            skill_counts.update(s_list)

    user_skills_clean = {s.lower().strip() for s in user_skills if s.strip()}

    possessed_skills = []
    missing_core_skills = []
    missing_elective_skills = []
    learning_priority = []

    for skill, count in skill_counts.most_common():
        freq_pct = round((count / total_role_postings) * 100, 1)
        skill_entry = {
            "skill": skill,
            "frequency_count": count,
            "frequency_pct": freq_pct
        }

        if skill.lower() in user_skills_clean:
            possessed_skills.append(skill_entry)
        else:
            if freq_pct >= 45.0:
                missing_core_skills.append(skill_entry)
                learning_priority.append({**skill_entry, "priority": "High / Core Requirement", "tier": 1})
            elif freq_pct >= 15.0:
                missing_elective_skills.append(skill_entry)
                learning_priority.append({**skill_entry, "priority": "Medium / Competitive Advantage", "tier": 2})

    # Overall coverage over core skills
    total_core = len(possessed_skills) + len(missing_core_skills)
    core_coverage_pct = round((len(possessed_skills) / max(1, total_core)) * 100, 1)

    # Average salary for this target role
    avg_salary = 0.0
    if "salary_avg_usd" in role_df.columns and role_df["salary_avg_usd"].notna().any():
        avg_salary = round(float(role_df["salary_avg_usd"].dropna().mean()), 0)

    return {
        "target_role": target_role,
        "postings_count": total_role_postings,
        "avg_salary_usd": avg_salary,
        "core_coverage_pct": core_coverage_pct,
        "possessed_skills": possessed_skills,
        "missing_core_skills": missing_core_skills,
        "missing_elective_skills": missing_elective_skills,
        "recommended_learning_order": learning_priority,
        "disclaimer": (
            "Skill requirements are derived from empirical frequencies in posted listings. "
            "Individual hiring managers prioritize different tech stacks; no single job posting mandates all listed skills."
        )
    }
