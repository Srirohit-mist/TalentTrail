"""
Dashboard API Routes
"""

from fastapi import APIRouter
from backend.app.services.analytics_service import get_dashboard_summary, get_career_insights

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def get_summary():
    return get_dashboard_summary()


@router.get("/insights")
def get_insights():
    return get_career_insights()
