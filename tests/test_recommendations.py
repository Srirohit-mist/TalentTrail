"""
Automated Unit Tests for Career Recommendations and Ranking Evaluation
"""

import pytest
import pandas as pd
from src.recommendation import CareerRecommender, evaluate_recommendation_ranking
from src.missed_opportunities import detect_missed_opportunities
from src.data_generator import generate_synthetic_dataset
from src.preprocessing import preprocess_dataset


@pytest.fixture
def indexed_recommender():
    df_raw = generate_synthetic_dataset(100, random_seed=42)
    df_clean, _ = preprocess_dataset(df_raw)
    recommender = CareerRecommender(max_features=100)
    recommender.index_jobs(df_clean)
    return recommender, df_clean


def test_recommendation_generation(indexed_recommender):
    recommender, _ = indexed_recommender
    user_skills = ["Python", "SQL", "Pandas", "Scikit-learn", "Machine Learning"]
    recs = recommender.recommend_for_profile(user_skills, user_experience=3.0, top_n=5)

    assert len(recs) == 5
    assert recs[0]["composite_score"] >= recs[1]["composite_score"]
    assert "matching_skills" in recs[0]
    assert "missing_skills" in recs[0]
    assert "job_title" in recs[0]


def test_recommendation_ranking_metrics():
    mock_recs = [
        {"job_id": "JOB-001"},
        {"job_id": "JOB-002"},
        {"job_id": "JOB-003"},
        {"job_id": "JOB-004"},
        {"job_id": "JOB-005"}
    ]
    relevant_ids = ["JOB-001", "JOB-003", "JOB-010"]
    eval_metrics = evaluate_recommendation_ranking(mock_recs, relevant_ids, k=5)

    assert eval_metrics["precision_at_k"] == 0.4  # 2 hits out of 5
    assert eval_metrics["recall_at_k"] == round(2 / 3, 4)
    assert eval_metrics["average_precision_at_k"] > 0.0


def test_missed_opportunities_detection(indexed_recommender):
    _, df_clean = indexed_recommender
    user_skills = ["Python", "SQL", "Tableau", "Excel", "Data Analysis"]
    res = detect_missed_opportunities(
        df=df_clean,
        user_skills=user_skills,
        preferred_role="Data Scientist",
        top_n=3
    )

    assert "preferred_role_stats" in res
    assert "overlooked_roles" in res
    # Should identify roles other than Data Scientist (like Data Analyst, BI Analyst)
    for card in res["overlooked_roles"]:
        assert card["role_name"] != "Data Scientist"
        assert len(card["top_matching_skills"]) > 0
