"""
Pydantic Request & Response Schemas for TalentTrail API
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field


class JobModel(BaseModel):
    job_id: str
    job_title: str
    company: str
    location: Optional[str] = "Remote"
    industry: Optional[str] = "Technology"
    skills: List[str] = []
    skills_raw: Optional[str] = ""
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    salary_avg_usd: Optional[float] = None
    currency: Optional[str] = "USD"
    experience_years: float = 0.0
    employment_type: Optional[str] = "Full-time"
    remote_status: Optional[str] = "Remote"
    job_description: Optional[str] = ""
    posted_date: Optional[str] = None


class JobFilterParams(BaseModel):
    keyword: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    role_category: Optional[str] = None
    remote_status: Optional[str] = None
    min_salary: Optional[float] = None
    max_experience: Optional[float] = None
    required_skills: Optional[List[str]] = None
    page: int = 1
    page_size: int = 12
    sort_by: Optional[str] = "salary_desc"  # salary_desc, salary_asc, experience_asc, title_asc


class DashboardSummary(BaseModel):
    total_jobs: int
    unique_companies: int
    unique_roles: int
    tracked_skills: int
    salary_coverage_pct: float
    avg_salary_usd: float
    median_salary_usd: float
    remote_job_pct: float
    top_demanded_skills: List[Dict[str, Any]]
    top_job_roles: List[Dict[str, Any]]
    industry_breakdown: List[Dict[str, Any]]
    location_distribution: List[Dict[str, Any]]
    dataset_label: str
    data_health_score: float


class ResumeAnalyzeRequest(BaseModel):
    resume_text: str
    consent: bool = True


class ResumeAnalyzeResponse(BaseModel):
    detected_skills: List[str]
    skill_evidence: Dict[str, str]
    skills_by_category: Dict[str, List[str]]
    education: List[str]
    experience_indicators: List[str]
    project_keywords: List[str]
    completeness_score: float
    completeness_rubric: Dict[str, float]
    improvement_suggestions: List[str]
    target_role_fit: Optional[Dict[str, Any]] = None


class CareerRecommendationRequest(BaseModel):
    skills: List[str]
    experience_years: float = 2.0
    preferred_role: Optional[str] = None
    preferred_location: Optional[str] = None
    top_n: int = 8


class CareerRecommendationItem(BaseModel):
    job_id: str
    job_title: str
    company: str
    standard_role: str
    location: str
    salary_avg_usd: Optional[float]
    experience_required: float
    composite_score: float
    skill_coverage_pct: float
    similarity_score: float
    matching_skills: List[str]
    missing_skills: List[str]
    job_description_snippet: str
    explanation: str


class CareerCompareRequest(BaseModel):
    roles: List[str]  # Up to 3 roles


class CareerCompareResponse(BaseModel):
    compared_roles: List[Dict[str, Any]]
    common_skills: List[str]
    differentiating_skills: Dict[str, List[str]]


class CareerSimulateRequest(BaseModel):
    base_skills: List[str]
    hypothetical_skills: List[str]
    match_threshold_pct: float = 50.0


class SkillGapRequest(BaseModel):
    target_role: str
    user_skills: List[str]


class SalaryPredictRequest(BaseModel):
    standard_role: Optional[str] = None
    job_title: Optional[str] = None
    experience_years: float = 3.0
    location_clean: Optional[str] = None
    location: Optional[str] = None
    industry: str = "Technology"
    employment_type: str = "Full-time"
    skill_count: int = 6
    skills: Optional[Any] = None
    is_remote: Optional[bool] = None


class SalaryPredictResponse(BaseModel):
    predicted_salary_usd: float
    lower_bound_usd: float
    upper_bound_usd: float
    confidence_level: str
    margin_of_error_usd: float
    model_used: str
    similar_records: List[Dict[str, Any]]
    evaluation_benchmarks: Dict[str, Any]
    explainability: Dict[str, Any]


class RoadmapRequest(BaseModel):
    current_skills: List[str]
    target_role: str
    estimated_weekly_hours: float = 10.0


class RoadmapResponse(BaseModel):
    target_role: str
    total_estimated_weeks: int
    milestones: List[Dict[str, Any]]
    suggested_projects: List[Dict[str, Any]]


class MapOpportunityPoint(BaseModel):
    city: str
    country: str
    latitude: float
    longitude: float
    job_count: int
    avg_salary_usd: Optional[float]
    top_roles: List[str]
    top_skills: List[str]
    remote_friendly: bool


# --- AI Intelligence Schemas (OpenRouter Powered) ---

class AIChatMessage(BaseModel):
    role: str
    content: str


class AIChatRequest(BaseModel):
    messages: List[AIChatMessage]
    profile_context: Optional[Dict[str, Any]] = None


class AIChatResponse(BaseModel):
    reply: str
    model: Optional[str] = None
    source: str
    suggested_followups: List[str] = []


class AIResumeCritiqueRequest(BaseModel):
    resume_text: str
    target_role: Optional[str] = "Data Scientist"
    detected_skills: Optional[List[str]] = None


class AIResumeCritiqueResponse(BaseModel):
    ats_score: float
    executive_summary_critique: str
    recommended_executive_summary: str
    bullet_rewrites: List[Dict[str, Any]]
    missing_critical_keywords: List[str]
    top_strengths: List[str]
    actionable_next_steps: List[str]
    model: Optional[str] = None
    source: Optional[str] = None


class AIInterviewGenRequest(BaseModel):
    target_role: str = "Data Scientist"
    skills: Optional[List[str]] = None
    difficulty: str = "Mid-Senior"


class AIInterviewEvalRequest(BaseModel):
    question: str
    candidate_answer: str
    target_role: str = "Data Scientist"


class AICoverLetterRequest(BaseModel):
    job_title: str
    company: str
    job_description: Optional[str] = ""
    profile_context: Optional[Dict[str, Any]] = None


class AISalaryNegotiationRequest(BaseModel):
    target_role: str
    predicted_salary: float
    location: Optional[str] = "San Francisco, CA"
    user_skills: Optional[List[str]] = None


class AIRoadmapEnrichRequest(BaseModel):
    target_role: str
    missing_skills: List[str]
    weekly_hours: float = 10.0


# ---------------- AUTHENTICATION & SECURITY SCHEMAS ---------------- #

class UserRegisterRequest(BaseModel):
    username: str
    email: Optional[str] = None
    password: str
    full_name: Optional[str] = None
    target_role: Optional[str] = "Data Scientist"
    location: Optional[str] = "Bengaluru, Karnataka"
    role: Optional[str] = "candidate"


class UserLoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = 86400  # seconds (24h)
    user: Dict[str, Any]


class UserProfileResponse(BaseModel):
    id: int
    username: str
    email: Optional[str] = None
    role: str
    full_name: Optional[str] = None
    current_role: Optional[str] = None
    target_role: Optional[str] = None
    experience_years: Optional[float] = 0.0
    location: Optional[str] = None
    consent_given: bool = True
    created_at: Optional[str] = None


class UserProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    current_role: Optional[str] = None
    target_role: Optional[str] = None
    experience_years: Optional[float] = None
    location: Optional[str] = None
    consent_given: Optional[bool] = None


