"""
TalentTrail Hidden Skill Combination Detector
Calculates pairwise skill co-occurrence matrices, support, confidence, lift,
and comparative compensation distributions across complementary skill bundles.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple, Optional
from collections import Counter


def build_cooccurrence_matrix(df: pd.DataFrame, top_n_skills: int = 20) -> Tuple[pd.DataFrame, List[str]]:
    """
    Computes symmetric co-occurrence matrix for the top N most frequent skills.
    """
    if "skill_list" not in df.columns or df.empty:
        return pd.DataFrame(), []

    # Get top N skills
    counter = Counter()
    for lst in df["skill_list"]:
        if isinstance(lst, list):
            counter.update(lst)
    
    top_skills = [s for s, _ in counter.most_common(top_n_skills)]
    n = len(top_skills)
    skill_to_idx = {s: i for i, s in enumerate(top_skills)}
    
    matrix = np.zeros((n, n), dtype=int)

    for lst in df["skill_list"]:
        if not isinstance(lst, list):
            continue
        present = [skill_to_idx[s] for s in lst if s in skill_to_idx]
        for i in range(len(present)):
            for j in range(len(present)):
                matrix[present[i], present[j]] += 1

    df_matrix = pd.DataFrame(matrix, index=top_skills, columns=top_skills)
    return df_matrix, top_skills


def compute_association_rules(df: pd.DataFrame, min_support: float = 0.05,
                              min_confidence: float = 0.25, top_n: int = 30) -> pd.DataFrame:
    """
    Computes Support, Confidence, and Lift for skill pairs (A -> B).
    Demonstrates market-basket analysis / association rule mining concepts.
    """
    total_jobs = len(df)
    if total_jobs == 0 or "skill_list" not in df.columns:
        return pd.DataFrame()

    skill_counts = Counter()
    pair_counts = Counter()

    for lst in df["skill_list"]:
        if not isinstance(lst, list):
            continue
        unique_skills = sorted(list(set(lst)))
        for s in unique_skills:
            skill_counts[s] += 1
        for i in range(len(unique_skills)):
            for j in range(i + 1, len(unique_skills)):
                pair_counts[(unique_skills[i], unique_skills[j])] += 1
                pair_counts[(unique_skills[j], unique_skills[i])] += 1

    rules = []
    for (s_a, s_b), pair_count in pair_counts.items():
        support = pair_count / total_jobs
        if support < min_support:
            continue
            
        count_a = skill_counts[s_a]
        count_b = skill_counts[s_b]
        
        confidence = pair_count / count_a
        if confidence < min_confidence:
            continue
            
        support_b = count_b / total_jobs
        lift = confidence / support_b if support_b > 0 else 1.0

        rules.append({
            "antecedent": s_a,
            "consequent": s_b,
            "rule": f"{s_a}  -->  {s_b}",
            "cooccurrence_count": pair_count,
            "support": round(support, 3),
            "confidence": round(confidence, 3),
            "lift": round(lift, 2)
        })

    df_rules = pd.DataFrame(rules)
    if not df_rules.empty:
        df_rules = df_rules.sort_values(by="lift", ascending=False).head(top_n).reset_index(drop=True)
    return df_rules


def compare_skill_bundle_salaries(df: pd.DataFrame, skill_a: str, skill_b: str) -> Dict[str, Any]:
    """
    Analyzes salary distributions across four cohorts:
    Neither, Skill A only, Skill B only, Both Skills.
    Strictly emphasizes correlation vs causation.
    """
    sal_col = "salary_avg_usd"
    if sal_col not in df.columns or df.empty:
        return {"error": "Salary data not available."}

    valid = df.dropna(subset=[sal_col, "skill_list"]).copy()
    if len(valid) < 20:
        return {"error": "Insufficient salary records for bundle comparison."}

    sa_lower = skill_a.lower().strip()
    sb_lower = skill_b.lower().strip()

    def has_skill(lst, s):
        return any(item.lower() == s for item in lst) if isinstance(lst, list) else False

    valid["has_a"] = valid["skill_list"].apply(lambda lst: has_skill(lst, sa_lower))
    valid["has_b"] = valid["skill_list"].apply(lambda lst: has_skill(lst, sb_lower))

    neither = valid[(~valid["has_a"]) & (~valid["has_b"])][sal_col]
    only_a = valid[(valid["has_a"]) & (~valid["has_b"])][sal_col]
    only_b = valid[(~valid["has_a"]) & (valid["has_b"])][sal_col]
    both = valid[(valid["has_a"]) & (valid["has_b"])][sal_col]

    def stats_dict(series, name):
        if len(series) == 0:
            return {"cohort": name, "count": 0, "median": 0.0, "mean": 0.0}
        return {
            "cohort": name,
            "count": len(series),
            "median": round(float(series.median()), 0),
            "mean": round(float(series.mean()), 0),
            "std": round(float(series.std()), 0) if len(series) > 1 else 0.0
        }

    return {
        "skill_a": skill_a,
        "skill_b": skill_b,
        "neither": stats_dict(neither, f"Neither ({skill_a} / {skill_b})"),
        "only_a": stats_dict(only_a, f"{skill_a} Only"),
        "only_b": stats_dict(only_b, f"{skill_b} Only"),
        "both": stats_dict(both, f"Synergistic Pair ({skill_a} + {skill_b})"),
        "scientific_caution": (
            "Caution: Co-occurrence and higher median compensation reflect market bundling, "
            "seniority bias, and industry concentration. Correlation does not imply direct causation."
        )
    }
