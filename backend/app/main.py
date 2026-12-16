"""
TalentTrail FastAPI Application Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.database.connection import init_orm_db, SessionLocal
from backend.app.database.models import User, Profile
from backend.app.api.routes_dashboard import router as dashboard_router
from backend.app.api.routes_jobs import router as jobs_router
from backend.app.api.routes_skills import router as skills_router
from backend.app.api.routes_resume import router as resume_router
from backend.app.api.routes_career import router as career_router
from backend.app.api.routes_salary import router as salary_router
from backend.app.api.routes_map import router as map_router
from backend.app.api.routes_roadmap import router as roadmap_router
from backend.app.api.routes_analytics import router as analytics_router
from backend.app.api.routes_ethics import router as ethics_router
from backend.app.api.routes_dataset import router as dataset_router
from backend.app.api.routes_ai import router as ai_router
from backend.app.api.routes_auth import router as auth_router
from fastapi import Request

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="REST APIs powering TalentTrail: Career Intelligence, Skill Gaps, and Salary ML Predictions"
)

# Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers under /api
app.include_router(auth_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")
app.include_router(jobs_router, prefix="/api")
app.include_router(skills_router, prefix="/api")
app.include_router(resume_router, prefix="/api")
app.include_router(career_router, prefix="/api")
app.include_router(salary_router, prefix="/api")
app.include_router(map_router, prefix="/api")
app.include_router(roadmap_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(ethics_router, prefix="/api")
app.include_router(dataset_router, prefix="/api")
app.include_router(ai_router, prefix="/api")


@app.on_event("startup")
def on_startup():
    init_orm_db()
    # Seed default user if not exists
    db = SessionLocal()
    try:
        from backend.app.core.security import hash_password
        # Seed Indian Candidate
        priya = db.query(User).filter(User.username == "priya_sharma").first()
        if not priya:
            priya = User(
                username="priya_sharma",
                email="priya.sharma@talenttrail.dev",
                password_hash=hash_password("talenttrail2026"),
                role="candidate"
            )
            db.add(priya)
            db.commit()
            db.refresh(priya)
            prof_priya = Profile(
                user_id=priya.id,
                full_name="Priya Sharma",
                current_role="Associate Data Scientist",
                target_role="Lead Machine Learning Engineer",
                experience_years=3.5,
                location="Bengaluru, Karnataka",
                consent_given=True,
                skills_json='["Python", "SQL", "Machine Learning", "PyTorch", "Docker", "FastAPI"]'
            )
            db.add(prof_priya)
            db.commit()

        user = db.query(User).filter(User.username == "alex_chen").first()
        if not user:
            user = User(
                username="alex_chen",
                email="alex.chen@example.com",
                password_hash=hash_password("talenttrail2026"),
                role="candidate"
            )
            db.add(user)
            db.commit()
            db.refresh(user)

            prof = Profile(
                user_id=user.id,
                full_name="Alex Chen",
                current_role="Aspiring Data Professional",
                target_role="Data Scientist",
                experience_years=3.0,
                location="Bengaluru, Karnataka",
                consent_given=True,
                skills_json='["Python", "SQL", "Machine Learning", "Pandas", "Scikit-learn", "Git"]'
            )
            db.add(prof)
            db.commit()
    finally:
        db.close()


@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs_url": "/docs",
        "status": "online"
    }


@app.get("/api/health")
def health():
    return {"status": "healthy", "service": "talenttrail-api"}
