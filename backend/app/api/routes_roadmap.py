"""
Career Roadmap API Routes
"""

from fastapi import APIRouter
from backend.app.schemas.api_schemas import RoadmapRequest
from backend.app.services.roadmap_service import generate_personalized_roadmap

router = APIRouter(prefix="/roadmap", tags=["Career Roadmap"])


@router.post("/generate")
def create_roadmap(payload: RoadmapRequest):
    return generate_personalized_roadmap(
        current_skills=payload.current_skills,
        target_role=payload.target_role,
        weekly_hours=payload.estimated_weekly_hours
    )
