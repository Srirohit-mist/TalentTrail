"""
TalentTrail Resume Processing Service
Handles PDF and DOCX extraction, verbatim evidence retrieval, and 100-point rubric completeness evaluation.
"""

import io
import re
from typing import Dict, Any, List, Tuple
import docx
from src.skill_extraction import extract_text_from_pdf, extract_skills_with_evidence


def extract_text_from_docx(file_bytes_or_stream: Any) -> str:
    """Extracts text from DOCX documents using python-docx."""
    try:
        if isinstance(file_bytes_or_stream, bytes):
            stream = io.BytesIO(file_bytes_or_stream)
        else:
            stream = file_bytes_or_stream
        doc = docx.Document(stream)
        text = "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
        return text
    except Exception as e:
        return f"[DOCX Parsing Error: {str(e)}]"


def parse_resume_document(file_bytes: bytes, filename: str) -> str:
    """Extracts plain text from either PDF, DOCX, or TXT."""
    fn = filename.lower()
    if fn.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    elif fn.endswith(".docx") or fn.endswith(".doc"):
        return extract_text_from_docx(file_bytes)
    else:
        try:
            return file_bytes.decode("utf-8", errors="replace")
        except Exception:
            return str(file_bytes)


def evaluate_resume_completeness(text: str, skills_count: int,
                                 has_education: bool, has_experience: bool,
                                 has_projects: bool) -> Tuple[float, Dict[str, float], List[str]]:
    """
    Computes explainable 100-point resume quality score with clear rubric criteria.
    """
    rubric = {
        "Contact Information": 0.0,
        "Professional Summary": 0.0,
        "Technical Skills Breadth": 0.0,
        "Work Experience Evidence": 0.0,
        "Academic Credentials": 0.0,
        "Project Impact Verbs": 0.0
    }
    suggestions = []

    # 1. Contact Info (Email or Phone) (10 pts)
    has_email = bool(re.search(r"[\w\.-]+@[\w\.-]+\.\w+", text))
    has_phone = bool(re.search(r"\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", text))
    if has_email and has_phone:
        rubric["Contact Information"] = 10.0
    elif has_email or has_phone:
        rubric["Contact Information"] = 7.0
        suggestions.append("Add both email and telephone contact info for maximum recruiter accessibility.")
    else:
        rubric["Contact Information"] = 3.0
        suggestions.append("Missing explicit email or phone number in contact header.")

    # 2. Professional Summary (10 pts)
    if re.search(r"\b(summary|profile|about me|objective|background)\b", text.lower()):
        rubric["Professional Summary"] = 10.0
    else:
        rubric["Professional Summary"] = 4.0
        suggestions.append("Include a concise 2-3 sentence Professional Summary highlighting career direction.")

    # 3. Skills Count (30 pts max - 5 pts per skill up to 30)
    skill_pts = min(30.0, skills_count * 5.0)
    rubric["Technical Skills Breadth"] = skill_pts
    if skills_count < 6:
        suggestions.append(f"Detected only {skills_count} verified skills. Aim for 7-10 relevant technical tools.")

    # 4. Work Experience & Quantifiable Impact (25 pts)
    has_numbers = bool(re.search(r"\b\d+%\b|\$\d+|\b\d+\s*(?:users|clients|models|pipelines)\b", text.lower()))
    if has_experience and has_numbers:
        rubric["Work Experience Evidence"] = 25.0
    elif has_experience:
        rubric["Work Experience Evidence"] = 18.0
        suggestions.append("Quantify project outcomes with numerical metrics (e.g. '% accuracy gain', 'reduced latency by X%').")
    else:
        rubric["Work Experience Evidence"] = 8.0
        suggestions.append("Clearly delineate work experience or internship tenures with dates.")

    # 5. Education Credentials (15 pts)
    if has_education:
        rubric["Academic Credentials"] = 15.0
    else:
        rubric["Academic Credentials"] = 5.0
        suggestions.append("Specify degree qualifications (B.S., M.S., Computer Science, Engineering, etc.).")

    # 6. Projects & Action Verbs (10 pts)
    if has_projects:
        rubric["Project Impact Verbs"] = 10.0
    else:
        rubric["Project Impact Verbs"] = 5.0
        suggestions.append("Begin project bullet points with strong action verbs: Engineered, Deployed, Built, Architected.")

    total_score = round(sum(rubric.values()), 1)
    return total_score, rubric, suggestions


def analyze_resume_text(text: str) -> Dict[str, Any]:
    """Analyzes resume text and generates completeness and skill extraction results."""
    skills_data = extract_skills_with_evidence(text)
    
    score, rubric, suggestions = evaluate_resume_completeness(
        text=text,
        skills_count=len(skills_data["detected_skills"]),
        has_education=bool(skills_data["education"]),
        has_experience=bool(skills_data["experience_indicators"]),
        has_projects=bool(skills_data["project_keywords"])
    )

    return {
        "detected_skills": skills_data["detected_skills"],
        "skill_evidence": skills_data["skill_evidence"],
        "skills_by_category": skills_data["skills_by_category"],
        "education": skills_data["education"],
        "experience_indicators": skills_data["experience_indicators"],
        "project_keywords": skills_data["project_keywords"],
        "completeness_score": score,
        "completeness_rubric": rubric,
        "improvement_suggestions": suggestions
    }
