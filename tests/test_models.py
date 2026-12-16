"""
Automated Unit Tests for Salary Regression, Clustering, and Anomaly Models
"""

import pytest
import numpy as np
import pandas as pd
from src.salary_prediction import SalaryPredictionPipeline
from src.clustering import CareerClusterAnalyzer
from src.anomaly_detection import detect_job_anomalies
from src.demand_forecasting import forecast_skill_demand, aggregate_skill_demand_by_month


@pytest.fixture
def sample_dataset():
    from src.data_generator import generate_synthetic_dataset
    from src.preprocessing import preprocess_dataset
    df_raw = generate_synthetic_dataset(150, random_seed=42)
    df_clean, _ = preprocess_dataset(df_raw)
    return df_clean


def test_salary_prediction_pipeline(sample_dataset):
    pipeline = SalaryPredictionPipeline(random_state=42)
    results = pipeline.train_and_evaluate(sample_dataset)

    assert "best_model" in results
    assert "Baseline (Mean)" in results["evaluation_table"]
    
    # Check best model beats baseline
    baseline_rmse = results["evaluation_table"]["Baseline (Mean)"]["test_rmse"]
    best_rmse = results["evaluation_table"][results["best_model"]]["test_rmse"]
    assert best_rmse < baseline_rmse

    # Prediction and confidence intervals
    pred = pipeline.predict_salary(
        standard_role="Data Scientist",
        experience_years=4.0,
        location_clean="New York, NY",
        industry="Technology"
    )
    assert pred["predicted_salary_usd"] > 30000
    assert pred["lower_bound_usd"] < pred["predicted_salary_usd"]
    assert pred["upper_bound_usd"] > pred["predicted_salary_usd"]


def test_career_clustering(sample_dataset):
    analyzer = CareerClusterAnalyzer(n_clusters=4, random_state=42)
    res = analyzer.fit(sample_dataset, method="kmeans")

    assert res["n_clusters"] == 4
    assert "silhouette_score" in res["metrics"]
    assert "davies_bouldin_index" in res["metrics"]
    assert len(res["cluster_summaries"]) == 4
    assert res["clustered_df"]["pca_x"].notna().all()


def test_anomaly_detection(sample_dataset):
    df_anom, summary = detect_job_anomalies(sample_dataset, contamination=0.05)

    assert "review_status" in df_anom.columns
    assert "anomaly_score" in df_anom.columns
    assert summary["total_audited"] == len(sample_dataset)
    assert summary["flagged_count"] >= 0


def test_demand_forecasting(sample_dataset):
    monthly_df = aggregate_skill_demand_by_month(sample_dataset, "Python")
    res = forecast_skill_demand(monthly_df, forecast_horizon=3)

    if res["is_sufficient"]:
        assert len(res["forecast_values"]) == 3
        assert "trend_direction" in res
        assert res["backtest_mae"] >= 0.0
    else:
        assert "Insufficient" in res["message"]
