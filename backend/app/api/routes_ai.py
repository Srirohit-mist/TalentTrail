"""
TalentTrail AI API Routes
Provides endpoints for AI Career Mentorship, Deep Resume Critique, Interview Lab,
Tailored Cover Letters, Salary Negotiation Strategy, and Roadmap Enrichment.
"""

from fastapi import APIRouter, HTTPException
from backend.app.schemas.api_schemas import (
    AIChatRequest,
    AIChatResponse,
    AIResumeCritiqueRequest,
    AIResumeCritiqueResponse,
    AIInterviewGenRequest,
    AIInterviewEvalRequest,
    AICoverLetterRequest,
    AISalaryNegotiationRequest,
    AIRoadmapEnrichRequest,
)
from backend.app.services.ai_service import (
    chat_with_career_mentor,
    critique_resume_with_ai,
    generate_mock_interview_questions,
    evaluate_mock_interview_answer,
    generate_ai_cover_letter,
    generate_salary_negotiation_strategy,
    enrich_roadmap_with_ai,
    check_ai_status,
)

router = APIRouter(prefix="/ai", tags=["AI Career Intelligence"])


@router.get("/status")
def ai_status():
    """Health check and model capability overview for AI subsystem."""
    return check_ai_status()


@router.post("/chat", response_model=AIChatResponse)
def ai_chat(payload: AIChatRequest):
    """
    Interactive Career Mentor chat with active candidate profile context.
    """
    messages_data = [{"role": m.role, "content": m.content} for m in payload.messages]
    if not messages_data:
        raise HTTPException(status_code=400, detail="Messages list cannot be empty.")
    
    return chat_with_career_mentor(
        messages=messages_data,
        profile_context=payload.profile_context
    )


@router.post("/resume-critique", response_model=AIResumeCritiqueResponse)
def ai_resume_critique(payload: AIResumeCritiqueRequest):
    """
    Deep ATS critique with bullet-point rewrites using XYZ formula and missing keyword detection.
    """
    if not payload.resume_text or len(payload.resume_text.strip()) < 10:
        raise HTTPException(status_code=400, detail="Resume text must not be empty.")

    return critique_resume_with_ai(
        resume_text=payload.resume_text,
        target_role=payload.target_role or "Data Scientist",
        detected_skills=payload.detected_skills
    )


@router.post("/interview/generate")
def ai_interview_generate(payload: AIInterviewGenRequest):
    """
    Generates 3 customized interview questions (Technical, System Design, STAR Behavioral).
    """
    return generate_mock_interview_questions(
        target_role=payload.target_role,
        skills=payload.skills,
        difficulty=payload.difficulty
    )


@router.post("/interview/evaluate")
def ai_interview_evaluate(payload: AIInterviewEvalRequest):
    """
    Scores and evaluates candidate's interview response with strengths, gaps, and exemplar answer.
    """
    if not payload.candidate_answer.strip():
        raise HTTPException(status_code=400, detail="Candidate answer cannot be empty.")
    
    return evaluate_mock_interview_answer(
        question=payload.question,
        candidate_answer=payload.candidate_answer,
        target_role=payload.target_role
    )


@router.post("/cover-letter")
def ai_cover_letter(payload: AICoverLetterRequest):
    """
    Generates targeted cover letter and 30-second elevator pitch tailored to job requirements.
    """
    if not payload.job_title or not payload.company:
        raise HTTPException(status_code=400, detail="Job title and company are required.")

    return generate_ai_cover_letter(
        job_title=payload.job_title,
        company=payload.company,
        job_description=payload.job_description or "",
        profile_context=payload.profile_context
    )


@router.post("/salary-negotiation")
def ai_salary_negotiation(payload: AISalaryNegotiationRequest):
    """
    Generates strategic salary negotiation scripts, target anchors, and non-salary levers.
    """
    skills = payload.user_skills or ["Python", "SQL", "Machine Learning"]
    loc = payload.location or "San Francisco, CA"
    return generate_salary_negotiation_strategy(
        target_role=payload.target_role,
        predicted_salary=payload.predicted_salary,
        location=loc,
        user_skills=skills
    )


@router.post("/roadmap-enrich")
def ai_roadmap_enrich(payload: AIRoadmapEnrichRequest):
    """
    Enriches curriculum with portfolio capstones, GitHub starter blueprints, and interview checklists.
    """
    return enrich_roadmap_with_ai(
        target_role=payload.target_role,
        missing_skills=payload.missing_skills,
        weekly_hours=payload.weekly_hours
    )
