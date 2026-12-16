"""
Automated Unit Tests for Preprocessing and Data Quality Audit
"""

import pytest
import pandas as pd
import numpy as np
from src.preprocessing import (
    preprocess_dataset, clean_skill_string,
    parse_numeric_experience, normalize_salary_record
)
from src.data_quality import evaluate_data_quality


def test_clean_skill_string():
    skills_raw = "python, SQL ; AWS / machine learning | DOCKER, python"
    skill_list, skill_str = clean_skill_string(skills_raw)
    
    assert "Python" in skill_list
    assert "SQL" in skill_list
    assert "AWS" in skill_list
    assert "Machine Learning" in skill_list
    assert "Docker" in skill_list
    # Assert deduplication
    assert skill_list.count("Python") == 1


def test_parse_numeric_experience():
    assert parse_numeric_experience("3-5 years") == 4.0
    assert parse_numeric_experience("5+ yrs") == 5.0
    assert parse_numeric_experience(2.5) == 2.5
    assert parse_numeric_experience(None) == 0.0


def test_normalize_salary_record():
    # USD
    row_usd = pd.Series({"salary_min": 100000, "salary_max": 120000, "currency": "USD"})
    min_sal, max_sal, avg_sal = normalize_salary_record(row_usd)
    assert min_sal == 100000.0
    assert max_sal == 120000.0
    assert avg_sal == 110000.0

    # Inverted min/max auto-correction
    row_inv = pd.Series({"salary_min": 150000, "salary_max": 100000, "currency": "USD"})
    min_inv, max_inv, avg_inv = normalize_salary_record(row_inv)
    assert min_inv == 100000.0
    assert max_inv == 150000.0


def test_preprocessing_audit_tracking():
    # Data with duplicates and missing values
    df_raw = pd.DataFrame([
        {"job_title": "Data Scientist", "company": "Tech Corp", "location": "New York", "skills": "Python, SQL", "salary_min": 100000, "salary_max": 120000, "currency": "USD"},
        {"job_title": "Data Scientist", "company": "Tech Corp", "location": "New York", "skills": "Python, SQL", "salary_min": 100000, "salary_max": 120000, "currency": "USD"}, # Duplicate
        {"job_title": "", "company": "Ghost Corp", "location": "Remote", "skills": "Python"}, # Missing title
        {"job_title": "ML Engineer", "company": "AI Corp", "location": "Remote", "skills": "PyTorch, Docker", "salary_min": 130000, "salary_max": 160000, "currency": "USD"}
    ])

    df_clean, audit = preprocess_dataset(df_raw)

    assert audit["dropped_duplicates"] == 1
    assert audit["dropped_missing_title_or_skills"] == 1
    assert audit["retained_rows"] == 2
    assert len(df_clean) == 2


def test_data_quality_evaluation():
    df = pd.DataFrame([
        {"job_title": "Data Scientist", "skills": "Python", "salary_avg_usd": 120000, "location": "Remote", "experience_years": 3.0, "skill_count": 1},
        {"job_title": "Data Analyst", "skills": "SQL", "salary_avg_usd": 80000, "location": "Austin", "experience_years": 2.0, "skill_count": 1}
    ])
    quality = evaluate_data_quality(df)

    assert quality["total_records"] == 2
    assert quality["overall_health_score"] >= 80.0
    assert quality["duplicate_count"] == 0
