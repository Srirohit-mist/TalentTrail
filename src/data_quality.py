"""
TalentTrail Data Quality and Audit Module
Calculates completeness, validity, uniqueness, outliers, and comprehensive dataset health scores.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple


def evaluate_data_quality(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Performs comprehensive data quality audit across multiple quality dimensions:
    - Completeness
    - Uniqueness
    - Validity
    - Outlier presence
    Returns metrics and an overall Data Health Score (0 to 100).
    """
    total_records = len(df)
    if total_records == 0:
        return {
            "total_records": 0,
            "overall_health_score": 0.0,
            "completeness_score": 0.0,
            "uniqueness_score": 0.0,
            "validity_score": 0.0,
            "missing_summary": {},
            "duplicate_count": 0,
            "outliers": {},
            "issues": ["Dataset is empty."]
        }

    # 1. Completeness Analysis
    missing_counts = df.isnull().sum().to_dict()
    missing_pcts = {k: round((v / total_records) * 100, 2) for k, v in missing_counts.items()}
    
    # Critical columns: job_title, skills, salary_avg_usd, location, experience_years
    critical_cols = [c for c in ["job_title", "skills", "salary_avg_usd", "location", "experience_years"] if c in df.columns]
    if critical_cols:
        critical_missing_avg = np.mean([missing_pcts[c] for c in critical_cols])
        completeness_score = max(0.0, round(100.0 - critical_missing_avg, 1))
    else:
        completeness_score = round(100.0 - np.mean(list(missing_pcts.values())), 1)

    # 2. Uniqueness Analysis
    check_cols = [c for c in ["job_title", "company", "location", "skills"] if c in df.columns]
    if check_cols:
        duplicate_count = int(df.duplicated(subset=check_cols).sum())
    else:
        duplicate_count = int(df.duplicated().sum())
    uniqueness_score = max(0.0, round(100.0 - (duplicate_count / total_records * 100.0), 1))

    # 3. Validity Analysis
    validity_deductions = 0.0
    issues: List[str] = []

    # Check for negative experience
    if "experience_years" in df.columns:
        neg_exp = (df["experience_years"] < 0).sum()
        if neg_exp > 0:
            validity_deductions += 10.0
            issues.append(f"Found {neg_exp} records with negative experience values.")

    # Check for inverted or zero salaries
    if "salary_min" in df.columns and "salary_max" in df.columns:
        inverted_sal = ((df["salary_min"].notna()) & (df["salary_max"].notna()) & 
                        (df["salary_min"] > df["salary_max"])).sum()
        if inverted_sal > 0:
            validity_deductions += 10.0
            issues.append(f"Found {inverted_sal} records where minimum salary exceeds maximum salary.")

    # Check for empty skill tokens
    if "skill_count" in df.columns:
        empty_skills = (df["skill_count"] == 0).sum()
        if empty_skills > 0:
            validity_deductions += 15.0
            issues.append(f"Found {empty_skills} records with zero extracted skills.")

    validity_score = max(0.0, round(100.0 - validity_deductions, 1))

    # 4. Outlier Detection (IQR & Z-score)
    outliers_report: Dict[str, Any] = {}
    numeric_cols = [c for c in ["salary_avg_usd", "experience_years"] if c in df.columns]

    for col in numeric_cols:
        valid_series = df[col].dropna()
        if len(valid_series) >= 10:
            q1 = valid_series.quantile(0.25)
            q3 = valid_series.quantile(0.75)
            iqr = q3 - q1
            lower_bound = q1 - 1.5 * iqr
            upper_bound = q3 + 1.5 * iqr
            iqr_outliers = valid_series[(valid_series < lower_bound) | (valid_series > upper_bound)]
            
            # Z-score method
            mean = valid_series.mean()
            std = valid_series.std()
            z_scores = np.abs((valid_series - mean) / (std if std > 0 else 1.0))
            z_outliers = valid_series[z_scores > 3.0]

            outliers_report[col] = {
                "q1": round(float(q1), 2),
                "q3": round(float(q3), 2),
                "iqr": round(float(iqr), 2),
                "lower_bound": round(float(lower_bound), 2),
                "upper_bound": round(float(upper_bound), 2),
                "iqr_outlier_count": len(iqr_outliers),
                "z_score_outlier_count": len(z_outliers)
            }

    # 5. Composite Health Score Calculation (Weighted: Completeness 40%, Uniqueness 30%, Validity 30%)
    overall_health_score = round(
        (0.40 * completeness_score) + (0.30 * uniqueness_score) + (0.30 * validity_score), 1
    )

    if duplicate_count > 0:
        issues.append(f"Detected {duplicate_count} duplicate job records in current view.")
    if "salary_avg_usd" in df.columns and missing_pcts.get("salary_avg_usd", 0) > 20:
        issues.append(f"Salary data coverage is low: {missing_pcts.get('salary_avg_usd')}% missing.")

    return {
        "total_records": total_records,
        "overall_health_score": overall_health_score,
        "completeness_score": completeness_score,
        "uniqueness_score": uniqueness_score,
        "validity_score": validity_score,
        "missing_counts": missing_counts,
        "missing_percentages": missing_pcts,
        "duplicate_count": duplicate_count,
        "outliers": outliers_report,
        "issues": issues
    }
