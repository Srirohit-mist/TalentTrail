"""
TalentTrail Exploratory Data Analysis & Descriptive Analytics Module
Covers FDS Module 2 & 3: Mean, median, mode, variance, standard deviation,
frequency distributions, correlation matrices, and grouping aggregations.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from collections import Counter


def compute_overview_kpis(df: pd.DataFrame) -> Dict[str, Any]:
    """Computes headline KPIs for Home Dashboard."""
    if df.empty:
        return {
            "total_jobs": 0, "unique_roles": 0, "unique_companies": 0,
            "tracked_skills": 0, "unique_locations": 0, "salary_coverage_pct": 0.0,
            "avg_salary_usd": 0.0, "median_salary_usd": 0.0
        }

    total_jobs = len(df)
    unique_roles = int(df["job_title"].nunique()) if "job_title" in df.columns else 0
    unique_companies = int(df["company"].nunique()) if "company" in df.columns else 0
    unique_locations = int(df["location_clean"].nunique()) if "location_clean" in df.columns else 0

    all_skills = set()
    if "skill_list" in df.columns:
        for skills in df["skill_list"]:
            if isinstance(skills, list):
                all_skills.update(skills)
    tracked_skills = len(all_skills)

    salary_col = "salary_avg_usd" if "salary_avg_usd" in df.columns else None
    if salary_col and df[salary_col].notna().sum() > 0:
        val_sal = df[salary_col].dropna()
        sal_cov = round((len(val_sal) / total_jobs) * 100, 1)
        avg_sal = round(float(val_sal.mean()), 2)
        med_sal = round(float(val_sal.median()), 2)
    else:
        sal_cov = 0.0
        avg_sal = 0.0
        med_sal = 0.0

    return {
        "total_jobs": total_jobs,
        "unique_roles": unique_roles,
        "unique_companies": unique_companies,
        "tracked_skills": tracked_skills,
        "unique_locations": unique_locations,
        "salary_coverage_pct": sal_cov,
        "avg_salary_usd": avg_sal,
        "median_salary_usd": med_sal
    }


def compute_descriptive_stats(df: pd.DataFrame, col: str) -> Dict[str, float]:
    """
    Computes rigorous descriptive metrics: mean, median, mode, variance, std dev, range, IQR.
    Demonstrates FDS Module 3 statistical concepts.
    """
    if col not in df.columns or df[col].dropna().empty:
        return {}

    series = df[col].dropna().astype(float)
    count = len(series)
    mean_val = float(series.mean())
    median_val = float(series.median())
    mode_series = series.mode()
    mode_val = float(mode_series.iloc[0]) if not mode_series.empty else mean_val
    var_val = float(series.var())
    std_val = float(series.std())
    min_val = float(series.min())
    max_val = float(series.max())
    range_val = max_val - min_val
    q1 = float(series.quantile(0.25))
    q3 = float(series.quantile(0.75))
    iqr_val = q3 - q1

    return {
        "count": count,
        "mean": round(mean_val, 2),
        "median": round(median_val, 2),
        "mode": round(mode_val, 2),
        "variance": round(var_val, 2),
        "std_dev": round(std_val, 2),
        "min": round(min_val, 2),
        "max": round(max_val, 2),
        "range": round(range_val, 2),
        "q1": round(q1, 2),
        "q3": round(q3, 2),
        "iqr": round(iqr_val, 2)
    }


def get_skill_frequencies(df: pd.DataFrame, top_n: int = 30) -> pd.DataFrame:
    """Returns top N skills and their frequency counts and percentages."""
    if "skill_list" not in df.columns or df.empty:
        return pd.DataFrame(columns=["skill", "count", "percentage"])

    counter = Counter()
    for s_list in df["skill_list"]:
        if isinstance(s_list, list):
            counter.update(s_list)

    total_jobs = len(df)
    items = counter.most_common(top_n)
    data = [
        {"skill": k, "count": v, "percentage": round((v / total_jobs) * 100, 1)}
        for k, v in items
    ]
    return pd.DataFrame(data)


def get_role_distribution(df: pd.DataFrame, top_n: int = 15) -> pd.DataFrame:
    """Counts job postings by canonical category or title."""
    col = "standard_role" if "standard_role" in df.columns else "job_title"
    if col not in df.columns or df.empty:
        return pd.DataFrame()
    counts = df[col].value_counts().head(top_n).reset_index()
    counts.columns = ["role", "count"]
    counts["percentage"] = (counts["count"] / len(df) * 100).round(1)
    return counts


def get_salary_by_role(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregates salary statistics (mean, median, min, max, count) grouped by job role."""
    sal_col = "salary_avg_usd"
    role_col = "standard_role" if "standard_role" in df.columns else "job_title"
    if sal_col not in df.columns or role_col not in df.columns or df.empty:
        return pd.DataFrame()

    valid_df = df.dropna(subset=[sal_col, role_col])
    if valid_df.empty:
        return pd.DataFrame()

    agg_df = valid_df.groupby(role_col)[sal_col].agg(
        count="count",
        mean="mean",
        median="median",
        std="std",
        min="min",
        max="max"
    ).reset_index()

    agg_df["mean"] = agg_df["mean"].round(0)
    agg_df["median"] = agg_df["median"].round(0)
    agg_df["std"] = agg_df["std"].fillna(0).round(0)
    agg_df = agg_df.sort_values(by="median", ascending=False)
    return agg_df


def get_monthly_posting_trends(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregates posting count over time (year-month)."""
    if "posted_year_month" not in df.columns or df["posted_year_month"].dropna().empty:
        return pd.DataFrame()

    counts = df["posted_year_month"].value_counts().sort_index().reset_index()
    counts.columns = ["period", "postings_count"]
    return counts


def compute_correlations(df: pd.DataFrame) -> pd.DataFrame:
    """Computes Pearson and Spearman correlation matrices across numeric features."""
    cols = [c for c in ["salary_avg_usd", "experience_years", "skill_count"] if c in df.columns]
    valid_df = df[cols].dropna()
    if len(valid_df) < 5:
        return pd.DataFrame()
    return valid_df.corr(method="pearson").round(3)
