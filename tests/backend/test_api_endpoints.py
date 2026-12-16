"""
Backend FastAPI API Integration Tests
"""

import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_dashboard_summary():
    response = client.get("/api/dashboard/summary")
    assert response.status_code == 200
    data = response.json()
    assert data["total_jobs"] > 500
    assert "top_demanded_skills" in data
    assert "top_job_roles" in data


def test_jobs_list_and_filters():
    # Filter options
    resp_filters = client.get("/api/jobs/filters")
    assert resp_filters.status_code == 200
    filters = resp_filters.json()
    assert len(filters["roles"]) > 0

    # Filtered jobs query
    resp_jobs = client.get("/api/jobs?page=1&page_size=5")
    assert resp_jobs.status_code == 200
    jobs_data = resp_jobs.json()
    assert len(jobs_data["jobs"]) == 5
    assert jobs_data["total_jobs"] > 500


def test_skills_trending():
    response = client.get("/api/skills/trending")
    assert response.status_code == 200
    data = response.json()
    assert len(data["most_demanded"]) > 0


def test_career_recommend():
    payload = {
        "skills": ["Python", "SQL", "Machine Learning"],
        "experience_years": 3.0,
        "top_n": 4
    }
    response = client.post("/api/career/recommend", json=payload)
    assert response.status_code == 200
    recs = response.json()
    assert len(recs) == 4
    assert "composite_score" in recs[0]
    assert "explanation" in recs[0]


def test_salary_predict():
    payload = {
        "standard_role": "Data Scientist",
        "experience_years": 4.0,
        "location_clean": "New York, NY",
        "industry": "Technology",
        "employment_type": "Full-time",
        "skill_count": 6
    }
    response = client.post("/api/salary/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["predicted_salary_usd"] > 30000
    assert data["lower_bound_usd"] < data["predicted_salary_usd"]
    assert data["upper_bound_usd"] > data["predicted_salary_usd"]


def test_map_opportunities():
    response = client.get("/api/map/opportunities")
    assert response.status_code == 200
    pts = response.json()
    assert len(pts) > 0
    assert "latitude" in pts[0]
    assert "longitude" in pts[0]


def test_ethics_data_quality():
    response = client.get("/api/ethics/data-quality")
    assert response.status_code == 200
    data = response.json()
    assert data["quality_scores"]["overall_health_score"] > 70.0


# --- OpenRouter AI Subsystem Integration Tests ---

def test_ai_status():
    resp = client.get("/api/ai/status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["provider"] == "OpenRouter"
    assert data["configured_key"] is True
    assert data["status"] == "active"


def test_ai_chat():
    payload = {
        "messages": [{"role": "user", "content": "What are the top 3 high-ROI skills?"}],
        "profile_context": {
            "skills": ["Python", "SQL"],
            "targetRole": "Data Scientist",
            "experienceYears": 2.0
        }
    }
    resp = client.post("/api/ai/chat", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert "reply" in data
    assert len(data["reply"]) > 20
    assert "source" in data


def test_ai_resume_critique():
    payload = {
        "resume_text": "Experienced Python and SQL developer with machine learning experience building prediction pipelines.",
        "target_role": "Data Scientist",
        "detected_skills": ["Python", "SQL", "Machine Learning"]
    }
    resp = client.post("/api/ai/resume-critique", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert "ats_score" in data
    assert data["ats_score"] > 0
    assert "bullet_rewrites" in data
    assert len(data["bullet_rewrites"]) > 0


def test_ai_interview_endpoints():
    # 1. Generate Questions
    gen_resp = client.post("/api/ai/interview/generate", json={
        "target_role": "Data Scientist",
        "skills": ["Python", "SQL"],
        "difficulty": "Mid-Senior"
    })
    assert gen_resp.status_code == 200
    questions = gen_resp.json().get("questions", [])
    assert len(questions) > 0

    # 2. Evaluate Answer
    eval_resp = client.post("/api/ai/interview/evaluate", json={
        "question": questions[0]["question"],
        "candidate_answer": "In situations with imbalanced data, I focus on PR-AUC instead of raw accuracy and evaluate SMOTE oversampling.",
        "target_role": "Data Scientist"
    })
    assert eval_resp.status_code == 200
    eval_data = eval_resp.json()
    assert "score" in eval_data
    assert "strengths" in eval_data


def test_ai_cover_letter():
    payload = {
        "job_title": "Senior Data Scientist",
        "company": "Stripe",
        "job_description": "Architect fraud detection ML models with high reliability."
    }
    resp = client.post("/api/ai/cover-letter", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert "cover_letter" in data
    assert "elevator_pitch" in data


def test_ai_salary_negotiation():
    payload = {
        "target_role": "Data Scientist",
        "predicted_salary": 165000.0,
        "location": "San Francisco, CA",
        "user_skills": ["Python", "SQL", "PyTorch"]
    }
    resp = client.post("/api/ai/salary-negotiation", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["target_anchor_salary"] > 165000.0
    assert "talking_points" in data
    assert len(data["talking_points"]) > 0


def test_ai_roadmap_enrich():
    payload = {
        "target_role": "Data Scientist",
        "missing_skills": ["AWS", "PyTorch"],
        "weekly_hours": 10.0
    }
    resp = client.post("/api/ai/roadmap-enrich", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert "capstone_project" in data
    assert "interview_mastery_checklist" in data

