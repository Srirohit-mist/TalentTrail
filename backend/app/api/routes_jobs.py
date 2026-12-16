"""
Jobs Explorer & Applications API Routes
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional, List
from backend.app.schemas.api_schemas import JobFilterParams
from backend.app.services.analytics_service import get_filtered_jobs, get_filter_options
from backend.app.database.connection import get_db
from backend.app.database.models import SavedJob, JobApplication

router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.get("")
def list_jobs(
    keyword: Optional[str] = None,
    search: Optional[str] = None,
    company: Optional[str] = None,
    location: Optional[str] = None,
    role_category: Optional[str] = None,
    role: Optional[str] = None,
    remote_status: Optional[str] = None,
    remote_only: Optional[bool] = None,
    min_salary: Optional[float] = None,
    max_experience: Optional[float] = None,
    page: Optional[int] = None,
    page_size: Optional[int] = None,
    skip: Optional[int] = None,
    limit: Optional[int] = None,
    sort_by: str = "salary_desc"
):
    actual_keyword = keyword or search
    actual_role = role_category or role
    actual_page_size = page_size or limit or 12
    actual_page = page if page is not None else ((skip // actual_page_size) + 1 if skip is not None else 1)
    actual_remote = "Remote" if remote_only else remote_status

    params = JobFilterParams(
        keyword=actual_keyword,
        company=company,
        location=location,
        role_category=actual_role,
        remote_status=actual_remote,
        min_salary=min_salary,
        max_experience=max_experience,
        page=actual_page,
        page_size=actual_page_size,
        sort_by=sort_by
    )
    result = get_filtered_jobs(params)
    # Provide both formats for frontend compatibility
    result["items"] = result["jobs"]
    result["total"] = result["total_jobs"]
    return result


@router.get("/filters")
def filter_options():
    return get_filter_options()


@router.post("/save")
def save_job_endpoint(payload: dict, db: Session = Depends(get_db)):
    job_id = payload.get("job_id")
    title = payload.get("title")
    company = payload.get("company")
    location = payload.get("location")
    sal_min = payload.get("salary_min")
    sal_max = payload.get("salary_max")
    user_id = payload.get("user_id", 1)

    existing = db.query(SavedJob).filter(SavedJob.user_id == user_id, SavedJob.job_id == job_id).first()
    if existing:
        return {"message": "Job already saved in profile.", "id": existing.id}

    saved = SavedJob(
        user_id=user_id,
        job_id=str(job_id),
        title=title,
        company=company,
        location=location,
        salary_min=sal_min,
        salary_max=sal_max
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return {"message": "Job saved successfully", "id": saved.id}


@router.get("/saved")
def get_saved_jobs(user_id: int = 1, db: Session = Depends(get_db)):
    saved = db.query(SavedJob).filter(SavedJob.user_id == user_id).all()
    return [{
        "id": s.id,
        "job_id": s.job_id,
        "title": s.title,
        "company": s.company,
        "location": s.location,
        "salary_min": s.salary_min,
        "salary_max": s.salary_max,
        "saved_at": s.saved_at.isoformat()
    } for s in saved]


@router.delete("/saved/{id}")
def delete_saved_job(id: int, db: Session = Depends(get_db)):
    record = db.query(SavedJob).filter(SavedJob.id == id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Saved job not found.")
    db.delete(record)
    db.commit()
    return {"message": "Saved job removed."}


@router.get("/applications")
def get_applications(user_id: int = 1, db: Session = Depends(get_db)):
    apps = db.query(JobApplication).filter(JobApplication.user_id == user_id).all()
    return [{
        "id": a.id,
        "job_id": a.job_id,
        "title": a.title,
        "company": a.company,
        "status": a.status,
        "notes": a.notes,
        "applied_at": a.applied_at.isoformat()
    } for a in apps]


@router.post("/applications")
def add_application(payload: dict, db: Session = Depends(get_db)):
    user_id = payload.get("user_id", 1)
    app = JobApplication(
        user_id=user_id,
        job_id=str(payload.get("job_id", "")),
        title=payload.get("title", ""),
        company=payload.get("company", ""),
        status=payload.get("status", "Applied"),
        notes=payload.get("notes", "")
    )
    db.add(app)
    db.commit()
    db.refresh(app)
    return {"message": "Application tracked.", "id": app.id}
