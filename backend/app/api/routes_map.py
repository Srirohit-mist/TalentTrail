"""
Geospatial Map API Routes
"""

from fastapi import APIRouter
from backend.app.services.analytics_service import get_map_opportunities

router = APIRouter(prefix="/map", tags=["Geospatial Map"])


@router.get("/opportunities")
def map_opportunities():
    return get_map_opportunities()
