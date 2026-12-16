"""
Advanced Analytics API Routes
"""

from fastapi import APIRouter
import pandas as pd
from backend.app.services.dataset_service import dataset_service
from src.exploratory_analysis import compute_correlations, compute_descriptive_stats
from src.feature_engineering import compute_pca_reduction
from backend.app.services.ml_service import get_anomaly_service

router = APIRouter(prefix="/analytics", tags=["Advanced Analytics"])


@router.get("/overview")
def analytics_overview():
    df = dataset_service.get_df()
    sal_stats = compute_descriptive_stats(df, "salary_avg_usd")
    exp_stats = compute_descriptive_stats(df, "experience_years")
    corr = compute_correlations(df)

    return {
        "salary_descriptive_stats": sal_stats,
        "experience_descriptive_stats": exp_stats,
        "correlations": corr.to_dict() if not corr.empty else {}
    }


@router.get("/pca")
def get_pca():
    df = dataset_service.get_df()
    from sklearn.feature_extraction.text import TfidfVectorizer
    vec = TfidfVectorizer(max_features=50, stop_words="english")
    X = vec.fit_transform(df["skills_clean"].fillna("")).toarray()
    res = compute_pca_reduction(X, n_components=3)

    points = []
    for i, row in df.head(100).iterrows():
        points.append({
            "title": row.get("job_title"),
            "role": row.get("standard_role"),
            "pc1": round(float(res["coords"][i, 0]), 3),
            "pc2": round(float(res["coords"][i, 1]), 3),
            "pc3": round(float(res["coords"][i, 2]), 3) if res["coords"].shape[1] > 2 else 0.0
        })

    return {
        "explained_variance_ratio": res["explained_variance_ratio"],
        "cumulative_variance": res["cumulative_variance"],
        "limitations": res["limitations"],
        "sample_points": points
    }


@router.get("/anomalies")
def get_anomalies(contamination: float = 0.05):
    return get_anomaly_service(contamination)
