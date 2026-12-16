"""
Automated Unit Tests for Career Future Simulator and Skill Gap Analysis
"""

import pytest
import pandas as pd
from src.skill_gap import analyze_role_skill_gap
from src.career_simulator import simulate_skill_impact
from src.data_generator import generate_synthetic_dataset
from src.preprocessing import preprocess_dataset


@pytest.fixture
def clean_jobs():
    df_raw = generate_synthetic_dataset(120, random_seed=42)
    df_clean, _ = preprocess_dataset(df_raw)
    return df_clean


def test_skill_gap_analysis(clean_jobs):
    user_skills = ["Python", "SQL"]
    gap = analyze_role_skill_gap(clean_jobs, target_role="Data Scientist", user_skills=user_skills)

    assert gap["postings_count"] > 0
    assert "core_coverage_pct" in gap
    assert len(gap["possessed_skills"]) >= 1
    assert len(gap["recommended_learning_order"]) > 0


def test_career_simulator_monotonicity(clean_jobs):
    base_skills = ["Python", "SQL"]
    hypothetical_skills = ["PyTorch", "Docker", "Machine Learning", "AWS"]

    sim = simulate_skill_impact(
        df=clean_jobs,
        base_skills=base_skills,
        hypothetical_skills=hypothetical_skills,
        match_threshold_pct=40.0
    )

    assert sim["original_matches"] <= sim["simulated_matches"]
    assert sim["delta_matches"] >= 0
    assert sim["avg_sim_coverage_pct"] >= sim["avg_base_coverage_pct"]
    assert len(sim["skill_attribution"]) == len(hypothetical_skills)
    
    # Verify base profile remained untouched
    assert set(sim["base_skills"]) == set(base_skills)
