"""
Resume Analyzer API Routes
"""

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from backend.app.schemas.api_schemas import ResumeAnalyzeRequest
from backend.app.services.resume_service import parse_resume_document, analyze_resume_text

router = APIRouter(prefix="/resume", tags=["Resume"])


@router.post("/upload")
@router.post("/analyze")
async def upload_resume(
    file: UploadFile = File(...),
    consent: bool = Form(True)
):
    if not consent:
        raise HTTPException(status_code=400, detail="User consent required for resume analysis.")

    content = await file.read()
    raw_text = parse_resume_document(content, file.filename)
    
    if not raw_text or raw_text.startswith("["):
        raise HTTPException(status_code=422, detail="Could not extract readable text from document.")

    res = analyze_resume_text(raw_text)
    return {
        "filename": file.filename,
        "extracted_text_snippet": raw_text[:300] + "...",
        **res
    }


@router.post("/analyze-text")
def analyze_text(payload: ResumeAnalyzeRequest):
    if not payload.consent:
        raise HTTPException(status_code=400, detail="User consent required.")
    return analyze_resume_text(payload.resume_text)
