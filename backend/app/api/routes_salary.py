"""
Salary Prediction & Analytics API Routes
"""

from fastapi import APIRouter
from backend.app.schemas.api_schemas import SalaryPredictRequest
from backend.app.services.ml_service import predict_salary_service, get_salary_analytics_overview

router = APIRouter(prefix="/salary", tags=["Salary Intelligence"])


@router.get("/stats")
@router.get("/analytics")
def salary_analytics():
    return get_salary_analytics_overview()


@router.post("/predict")
def predict_salary(payload: SalaryPredictRequest):
    role = payload.standard_role or payload.job_title or "Data Scientist"
    loc = payload.location_clean or payload.location or "San Francisco, CA"
    sc = payload.skill_count
    if payload.skills and isinstance(payload.skills, str):
        sc = len([s for s in payload.skills.split(",") if s.strip()])
    elif payload.skills and isinstance(payload.skills, list):
        sc = len(payload.skills)

    res = predict_salary_service(
        standard_role=role,
        experience_years=payload.experience_years,
        location_clean=loc,
        industry=payload.industry,
        employment_type=payload.employment_type,
        skill_count=sc
    )
    res["predicted_salary"] = res["predicted_salary_usd"]
    res["ci_lower"] = res["lower_bound_usd"]
    res["ci_upper"] = res["upper_bound_usd"]
    return res
