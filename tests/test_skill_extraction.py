"""
Automated Unit Tests for Resume Skill Extraction & Comparison
"""

import pytest
from src.skill_extraction import (
    extract_skills_with_evidence, compare_user_skills_with_job
)


def test_extract_skills_with_evidence():
    sample_resume_text = """
    Jane Doe
    Senior Data Scientist with 6 years of experience in Machine Learning, Python, and SQL.
    Education: Master of Science in Computer Science.
    Projects:
    - Built deep neural networks using PyTorch and TensorFlow for Computer Vision.
    - Designed scalable ETL pipelines with Apache Spark and Docker on AWS.
    - Created business dashboards in Tableau.
    """

    res = extract_skills_with_evidence(sample_resume_text)

    detected = res["detected_skills"]
    assert "Python" in detected
    assert "SQL" in detected
    assert "Machine Learning" in detected
    assert "PyTorch" in detected
    assert "AWS" in detected
    assert "Tableau" in detected

    # Verify evidence exists and is non-empty
    for skill in ["Python", "PyTorch", "AWS"]:
        assert skill in res["skill_evidence"]
        assert len(res["skill_evidence"][skill]) > 0

    # Verify no fabrication of skills not mentioned
    assert "Rust" not in detected
    assert "Cobol" not in detected


def test_compare_user_skills_with_job():
    user_skills = ["Python", "SQL", "Pandas", "Scikit-learn"]
    job_skills = ["Python", "SQL", "PyTorch", "AWS", "Docker"]

    comp = compare_user_skills_with_job(user_skills, job_skills)

    assert set(comp["matching_skills"]) == {"Python", "SQL"}
    assert set(comp["missing_skills"]) == {"PyTorch", "AWS", "Docker"}
    assert comp["coverage_percentage"] == 40.0
    assert comp["matched_count"] == 2
    assert comp["total_required_count"] == 5
