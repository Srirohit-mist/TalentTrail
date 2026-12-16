"""
Career Recommendations, Comparison, Simulator & Radar API Routes
"""

from fastapi import APIRouter
from typing import List, Optional
from backend.app.schemas.api_schemas import (
    CareerRecommendationRequest, CareerCompareRequest, CareerSimulateRequest
)
from backend.app.services.recommendation_service import (
    recommend_careers_service, compare_careers_service,
    simulate_career_service, missed_opportunities_service, learning_roi_service
)
from backend.app.services.ml_service import get_clustering_service

router = APIRouter(prefix="/career", tags=["Career Intelligence"])


@router.post("/recommend")
def recommend_careers(payload: CareerRecommendationRequest):
    return recommend_careers_service(
        skills=payload.skills,
        experience_years=payload.experience_years,
        preferred_role=payload.preferred_role,
        preferred_location=payload.preferred_location,
        top_n=payload.top_n
    )


@router.post("/compare")
def compare_careers(payload: CareerCompareRequest):
    return compare_careers_service(payload.roles)


@router.post("/simulate")
def simulate_career(payload: CareerSimulateRequest):
    return simulate_career_service(
        base_skills=payload.base_skills,
        hypothetical_skills=payload.hypothetical_skills,
        threshold=payload.match_threshold_pct
    )


@router.post("/radar")
def missed_opportunity_radar(payload: dict):
    skills = payload.get("skills", ["Python", "SQL", "Pandas"])
    pref_role = payload.get("preferred_role", "Data Scientist")
    exp = payload.get("experience_years", 2.0)
    return missed_opportunities_service(skills, pref_role, exp)


@router.get("/neighbourhoods")
def career_neighbourhoods(k: int = 5, method: str = "kmeans"):
    return get_clustering_service(n_clusters=k, method=method)


@router.post("/learning-roi")
def learning_roi(payload: dict):
    curr = payload.get("current_skills", ["Python", "SQL"])
    target = payload.get("target_role", "Data Scientist")
    learn = payload.get("skills_to_learn", ["PyTorch", "Docker"])
    hours = payload.get("estimated_learning_hours", 60.0)
    return learning_roi_service(curr, target, learn, hours)
