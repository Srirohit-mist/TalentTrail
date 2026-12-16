"""
TalentTrail Machine Learning Service
Wraps Salary Regression Models, PCA & t-SNE Projections,
K-Means & Hierarchical Clustering, and Isolation Forest Anomaly Detection.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional
from backend.app.services.dataset_service import dataset_service
from src.salary_prediction import SalaryPredictionPipeline, find_similar_salary_records
from src.explainability import explain_salary_prediction
from src.clustering import CareerClusterAnalyzer, recommend_role_transitions
from src.anomaly_detection import detect_job_anomalies
from src.demand_forecasting import (
    aggregate_skill_demand_by_month, forecast_skill_demand, get_skill_growth_leaderboard
)
from src.feature_engineering import compute_pca_reduction, compute_tsne_reduction

_salary_pipeline: Optional[SalaryPredictionPipeline] = None


def get_or_train_salary_pipeline() -> SalaryPredictionPipeline:
    global _salary_pipeline
    df = dataset_service.get_df()
    if _salary_pipeline is None:
        _salary_pipeline = SalaryPredictionPipeline(random_state=42)
        try:
            _salary_pipeline.train_and_evaluate(df)
        except Exception:
            pass
    return _salary_pipeline


def predict_salary_service(standard_role: str, experience_years: float,
                           location_clean: str, industry: str,
                           employment_type: str, skill_count: int) -> Dict[str, Any]:
    pipeline = get_or_train_salary_pipeline()
    df = dataset_service.get_df()

    pred_res = pipeline.predict_salary(
        standard_role=standard_role,
        experience_years=experience_years,
        location_clean=location_clean,
        industry=industry,
        employment_type=employment_type,
        skill_count=skill_count
    )

    similar = find_similar_salary_records(df, standard_role, experience_years, top_n=4)
    similar_records = similar.to_dict("records") if not similar.empty else []

    expl = explain_salary_prediction(pred_res, {
        "standard_role": standard_role,
        "experience_years": experience_years,
        "location_clean": location_clean
    })

    return {
        **pred_res,
        "similar_records": similar_records,
        "evaluation_benchmarks": pipeline.evaluation_results,
        "explainability": expl
    }


def get_salary_analytics_overview() -> Dict[str, Any]:
    df = dataset_service.get_df()
    pipeline = get_or_train_salary_pipeline()

    # Distribution by role
    sal_by_role = df.dropna(subset=["salary_avg_usd", "standard_role"]).groupby("standard_role")["salary_avg_usd"].agg(
        median="median", mean="mean", count="count"
    ).reset_index()
    sal_by_role = sal_by_role.sort_values(by="median", ascending=False).to_dict("records")

    # Distribution by experience
    df_exp = df.dropna(subset=["salary_avg_usd", "experience_years"]).copy()
    df_exp["exp_bracket"] = pd.cut(df_exp["experience_years"], bins=[-1, 2, 5, 8, 20], labels=["0-2 Yrs", "3-5 Yrs", "6-8 Yrs", "9+ Yrs"])
    sal_by_exp = df_exp.groupby("exp_bracket", observed=False)["salary_avg_usd"].agg(
        median="median", mean="mean", count="count"
    ).reset_index().to_dict("records")

    return {
        "evaluation_table": pipeline.evaluation_results,
        "best_model": pipeline.best_model_name,
        "salary_by_role": sal_by_role,
        "salary_by_experience": sal_by_exp
    }


def get_clustering_service(n_clusters: int = 5, method: str = "kmeans") -> Dict[str, Any]:
    df = dataset_service.get_df()
    analyzer = CareerClusterAnalyzer(n_clusters=n_clusters, random_state=42)
    res = analyzer.fit(df, method=method)

    c_df = res["clustered_df"]
    points = []
    for _, r in c_df.head(150).iterrows():
        points.append({
            "job_id": str(r.get("job_id", "")),
            "title": str(r.get("job_title", "")),
            "role": str(r.get("standard_role", "")),
            "cluster": int(r.get("cluster", 0)),
            "pca_x": round(float(r.get("pca_x", 0.0)), 3),
            "pca_y": round(float(r.get("pca_y", 0.0)), 3),
            "tsne_x": round(float(r.get("tsne_x", 0.0)), 3),
            "tsne_y": round(float(r.get("tsne_y", 0.0)), 3),
            "salary": r.get("salary_avg_usd")
        })

    return {
        "metrics": res["metrics"],
        "cluster_summaries": res["cluster_summaries"],
        "sample_points": points
    }


def get_anomaly_service(contamination: float = 0.05) -> Dict[str, Any]:
    df = dataset_service.get_df()
    df_anom, summary = detect_job_anomalies(df, contamination=contamination)

    flagged = df_anom[df_anom["review_status"] == "Needs Review"].head(30)
    flagged_records = []
    for _, r in flagged.iterrows():
        flagged_records.append({
            "job_id": r.get("job_id"),
            "job_title": r.get("job_title"),
            "company": r.get("company"),
            "experience": r.get("experience_years"),
            "salary": r.get("salary_avg_usd"),
            "anomaly_score": r.get("anomaly_score"),
            "flags": r.get("rule_flags", [])
        })

    return {
        "summary": summary,
        "flagged_postings": flagged_records
    }
