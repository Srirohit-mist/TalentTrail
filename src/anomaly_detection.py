"""
TalentTrail Job Description Anomaly Detector
Combines transparent rule-based audits with Isolation Forest statistical anomaly scoring.
Designates findings as review flags rather than definitive fraud judgments.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler


def run_rule_based_audit(row: pd.Series, role_salary_medians: Dict[str, float]) -> List[str]:
    """Evaluates transparent heuristic checks on a single job listing."""
    flags: List[str] = []
    
    title = str(row.get("job_title", "")).strip()
    desc = str(row.get("job_description", "")).strip()
    exp = float(row.get("experience_years", 0.0))
    sal = row.get("salary_avg_usd")
    standard_role = str(row.get("standard_role", ""))

    # 1. Missing or severely truncated title
    if not title or len(title) < 3:
        flags.append("Missing or truncated job title (< 3 chars).")

    # 2. Description length extremes
    if len(desc) < 25:
        flags.append("Abnormally brief job description (< 25 chars).")
    elif len(desc) > 4000:
        flags.append("Unusually long unstructured job description (> 4000 chars).")

    # 3. Missing salary disclosure
    if pd.isna(sal) or sal <= 0:
        flags.append("Salary details omitted (lack of compensation transparency).")

    # 4. Junior/Intern experience mismatch
    if ("intern" in title.lower() or "junior" in title.lower()) and exp >= 4.0:
        flags.append(f"Role title suggests Junior/Intern but specifies {exp} years required experience.")

    # 5. Lead/Senior experience mismatch
    if ("senior" in title.lower() or "lead" in title.lower() or "principal" in title.lower()) and exp < 1.0:
        flags.append(f"Senior/Lead title with unusually low required experience ({exp} yrs).")

    # 6. Extreme compensation deviation from role median (> 3.5x or < 0.25x)
    if pd.notna(sal) and standard_role in role_salary_medians:
        median_sal = role_salary_medians[standard_role]
        if median_sal > 0:
            ratio = sal / median_sal
            if ratio > 3.0:
                flags.append(f"Salary (${sal:,.0f}) is > 300% of benchmark median (${median_sal:,.0f}).")
            elif ratio < 0.3:
                flags.append(f"Salary (${sal:,.0f}) is < 30% of benchmark median (${median_sal:,.0f}).")

    return flags


def detect_job_anomalies(df: pd.DataFrame, contamination: float = 0.05) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Applies dual-tier anomaly detection: transparent rule checks + Isolation Forest.
    Outputs annotated DataFrame and review summary.
    """
    if df.empty:
        return df, {"total_audited": 0, "flagged_count": 0, "flagged_pct": 0.0}

    df_out = df.copy()

    # Benchmark role medians for salary deviation
    role_medians = {}
    if "salary_avg_usd" in df_out.columns:
        role_medians = df_out.dropna(subset=["salary_avg_usd"]).groupby("standard_role")["salary_avg_usd"].median().to_dict()

    # Rule-based flagging
    rule_flags = [run_rule_based_audit(row, role_medians) for _, row in df_out.iterrows()]
    df_out["rule_flags"] = rule_flags
    df_out["rule_flag_count"] = [len(f) for f in rule_flags]

    # Description character length
    df_out["desc_length"] = df_out["job_description"].fillna("").astype(str).str.len()

    # Statistical Anomaly Detection (Isolation Forest)
    # Numerical feature space: desc_length, experience_years, salary_avg_usd
    feat_cols = ["desc_length", "experience_years"]
    if "salary_avg_usd" in df_out.columns:
        sal_fill = df_out["salary_avg_usd"].fillna(df_out["salary_avg_usd"].median() if df_out["salary_avg_usd"].notna().any() else 90000.0)
        df_temp = df_out[feat_cols].copy()
        df_temp["salary_filled"] = sal_fill
    else:
        df_temp = df_out[feat_cols].copy()

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(df_temp)

    iso = IsolationForest(
        n_estimators=100,
        contamination=contamination,
        random_state=42
    )
    iso_preds = iso.fit_predict(X_scaled)  # -1 for anomaly, 1 for normal
    iso_scores = -iso.score_samples(X_scaled)  # Higher score = more anomalous

    df_out["is_statistical_anomaly"] = iso_preds == -1
    df_out["anomaly_score"] = np.round(iso_scores, 3)

    # Combined decision: flagged if any rule triggered OR statistical outlier
    df_out["review_status"] = np.where(
        (df_out["rule_flag_count"] > 0) | (df_out["is_statistical_anomaly"]),
        "Needs Review",
        "Standard"
    )

    total_audited = len(df_out)
    flagged_count = int((df_out["review_status"] == "Needs Review").sum())
    flagged_pct = round((flagged_count / total_audited) * 100, 1)

    summary = {
        "total_audited": total_audited,
        "flagged_count": flagged_count,
        "flagged_pct": flagged_pct,
        "rule_based_only": int(((df_out["rule_flag_count"] > 0) & (~df_out["is_statistical_anomaly"])).sum()),
        "statistical_only": int(((df_out["rule_flag_count"] == 0) & (df_out["is_statistical_anomaly"])).sum()),
        "both_flagged": int(((df_out["rule_flag_count"] > 0) & (df_out["is_statistical_anomaly"])).sum()),
        "disclaimer": (
            "Flags represent automated heuristic and statistical review signals, NOT verified proof of fraud or malice. "
            "Postings should be audited by human evaluators before any administrative action."
        )
    }

    return df_out, summary
