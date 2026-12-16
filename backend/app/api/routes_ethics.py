"""
Ethics, Privacy & Data Quality API Routes
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.services.dataset_service import dataset_service
from backend.app.database.connection import get_db
from backend.app.database.models import User, Profile, SavedJob, CareerSimulation, JobApplication

router = APIRouter(prefix="/ethics", tags=["Ethics & Data Quality"])


@router.get("/data-quality")
def data_quality_report():
    quality = dataset_service.get_quality()
    audit = dataset_service.data_audit
    return {
        "quality_scores": quality,
        "actions_taken": audit.get("actions_taken", []),
        "dropped_duplicates": audit.get("dropped_duplicates", 0),
        "dataset_label": dataset_service.stats.get("dataset_label", "Demonstration Dataset"),
        "is_synthetic": dataset_service.stats.get("is_synthetic", True)
    }


@router.delete("/user-data")
def purge_user_data(user_id: int = 1, db: Session = Depends(get_db)):
    """GDPR Article 17 Right to Erasure."""
    db.query(SavedJob).filter(SavedJob.user_id == user_id).delete()
    db.query(CareerSimulation).filter(CareerSimulation.user_id == user_id).delete()
    db.query(JobApplication).filter(JobApplication.user_id == user_id).delete()
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if profile:
        profile.skills_json = "[]"
    db.commit()
    return {"message": "All personal candidate data, applications, and simulations erased."}
