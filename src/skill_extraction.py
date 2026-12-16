"""
TalentTrail Skill & Resume Extraction Engine
Extracts technical competencies, education, experience, and tools from PDF/TXT resumes
with verbatim text evidence and zero speculative fabrication.
"""

import io
import re
from typing import Dict, List, Set, Any, Tuple, Optional

# Master skill taxonomy across Data Science, Engineering, Cloud, and Analytics
SKILL_TAXONOMY = {
    "Programming Languages": [
        "Python", "R", "SQL", "Java", "C++", "C#", "JavaScript", "TypeScript", "Go", "Scala", "Bash", "Rust"
    ],
    "Data Science & ML": [
        "Machine Learning", "Deep Learning", "NLP", "Natural Language Processing", "Computer Vision",
        "Scikit-learn", "TensorFlow", "PyTorch", "Keras", "Pandas", "NumPy", "SciPy", "Statistics",
        "Linear Algebra", "A/B Testing", "Transformers", "HuggingFace", "Reinforcement Learning"
    ],
    "Data Engineering & Databases": [
        "Apache Spark", "Spark", "Kafka", "Airflow", "Snowflake", "dbt", "Hadoop", "PostgreSQL",
        "MySQL", "MongoDB", "NoSQL", "Redis", "Data Modeling", "ETL", "Data Warehousing"
    ],
    "Cloud & DevOps": [
        "AWS", "GCP", "Google Cloud", "Azure", "Docker", "Kubernetes", "Terraform", "CI/CD",
        "Linux", "Git", "GitHub", "Prometheus", "FastAPI", "Flask", "Microservices"
    ],
    "BI & Visualization": [
        "Tableau", "Power BI", "Excel", "Data Visualization", "Matplotlib", "Seaborn",
        "Plotly", "Business Intelligence", "DAX"
    ],
    "Security & Systems": [
        "Network Security", "SIEM", "Penetration Testing", "Cryptography", "Firewall",
        "Incident Response", "Vulnerability Assessment", "Cloud Security"
    ],
    "Methodology & Product": [
        "Agile", "Scrum", "Jira", "Product Management", "Roadmapping", "Communication", "System Design"
    ]
}

EDUCATION_PATTERNS = [
    r"\b(?:ph\.?d|doctorate)\b",
    r"\b(?:m\.?s|master(?:'s)?|msc|m\.?tech)\b",
    r"\b(?:b\.?s|bachelor(?:'s)?|bsc|b\.?tech|b\.?e)\b",
    r"\b(?:computer science|data science|information technology|software engineering|mathematics|statistics|physics)\b"
]

EXPERIENCE_PATTERNS = [
    r"(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)(?:\s*of)?\s*(?:experience|work)",
    r"(?:senior|lead|principal|staff|junior|intern|associate|manager|director)"
]

PROJECT_ACTION_VERBS = [
    "developed", "built", "designed", "implemented", "deployed", "trained", "optimized",
    "engineered", "architected", "automated", "created", "evaluated", "launched", "fine-tuned"
]


def extract_text_from_pdf(file_bytes_or_stream: Any) -> str:
    """Extracts raw text from PDF bytes or stream using PyMuPDF (fitz) with graceful fallback."""
    try:
        try:
            import pymupdf as fitz
        except ImportError:
            import fitz  # fallback
        if isinstance(file_bytes_or_stream, bytes):
            doc = fitz.open(stream=file_bytes_or_stream, filetype="pdf")
        elif hasattr(file_bytes_or_stream, "read"):
            data = file_bytes_or_stream.read()
            doc = fitz.open(stream=data, filetype="pdf")
        else:
            doc = fitz.open(file_bytes_or_stream)
            
        text = ""
        for page in doc:
            text += page.get_text() + "\n"
        doc.close()
        return text.strip()
    except Exception as e:
        # Fallback if fitz fails
        return f"[PDF Parsing Error: {str(e)} - Please provide text resume]"


def extract_text_from_file(uploaded_file: Any) -> str:
    """Extracts plain text from either uploaded PDF or TXT resume."""
    filename = getattr(uploaded_file, "name", "").lower()
    
    if filename.endswith(".pdf"):
        return extract_text_from_pdf(uploaded_file)
    else:
        # TXT or fallback
        if hasattr(uploaded_file, "read"):
            content = uploaded_file.read()
            if isinstance(content, bytes):
                return content.decode("utf-8", errors="replace")
            return str(content)
        return str(uploaded_file)


def extract_skills_with_evidence(text: str) -> Dict[str, Any]:
    """
    Parses resume text for skills across taxonomy, returning detected skills,
    category breakdowns, and sentence-level evidence snippets.
    Does NOT fabricate skills not found in the resume.
    """
    if not text or text.startswith("[PDF Parsing Error"):
        return {
            "detected_skills": [],
            "skill_evidence": {},
            "skills_by_category": {},
            "education": [],
            "experience_indicators": [],
            "project_keywords": []
        }

    lines = [line.strip() for line in text.split("\n") if line.strip()]
    text_lower = text.lower()
    detected_skills = []
    skill_evidence: Dict[str, str] = {}
    skills_by_category: Dict[str, List[str]] = {}

    for category, skill_list in SKILL_TAXONOMY.items():
        cat_matches = []
        for skill in skill_list:
            # Word boundary matching to avoid partial word mismatches
            escaped_skill = re.escape(skill.lower())
            pattern = rf"(?<!\w){escaped_skill}(?!\w)"
            if re.search(pattern, text_lower):
                detected_skills.append(skill)
                cat_matches.append(skill)
                
                # Find line evidence
                evidence = ""
                for line in lines:
                    if re.search(pattern, line.lower()):
                        evidence = line[:120]  # snippet
                        break
                skill_evidence[skill] = evidence if evidence else f"Mentioned in resume context for {skill}."
                
        if cat_matches:
            skills_by_category[category] = cat_matches

    # Deduplicate while preserving order
    detected_skills = list(dict.fromkeys(detected_skills))

    # Education Extraction
    education_found = []
    for pat in EDUCATION_PATTERNS:
        matches = re.findall(pat, text_lower)
        for m in matches:
            clean_m = m.upper() if len(m) <= 4 else m.title()
            if clean_m not in education_found:
                education_found.append(clean_m)

    # Experience Indicators
    experience_found = []
    for pat in EXPERIENCE_PATTERNS:
        matches = re.finditer(pat, text_lower)
        for m in matches:
            snippet = m.group(0).strip()
            if snippet not in experience_found:
                experience_found.append(snippet)

    # Project Action Keywords
    projects_found = []
    for verb in PROJECT_ACTION_VERBS:
        if re.search(rf"\b{verb}\b", text_lower):
            projects_found.append(verb.title())

    return {
        "detected_skills": detected_skills,
        "skill_evidence": skill_evidence,
        "skills_by_category": skills_by_category,
        "education": education_found[:5],
        "experience_indicators": experience_found[:6],
        "project_keywords": projects_found[:8]
    }


def compare_user_skills_with_job(user_skills: List[str], job_skills: List[str]) -> Dict[str, Any]:
    """
    Performs rigorous set-theoretic comparison between confirmed user skills and job requirements.
    Calculates matching skills, missing skills, coverage percentage, and related taxonomy suggestions.
    """
    user_set = {s.lower(): s for s in user_skills}
    job_set = {s.lower(): s for s in job_skills}

    matching_keys = set(user_set.keys()).intersection(set(job_set.keys()))
    missing_keys = set(job_set.keys()) - set(user_set.keys())
    extra_keys = set(user_set.keys()) - set(job_set.keys())

    matching_skills = [job_set[k] for k in matching_keys]
    missing_skills = [job_set[k] for k in missing_keys]
    additional_candidate_skills = [user_set[k] for k in extra_keys]

    total_job_skills = len(job_set)
    coverage_pct = round((len(matching_skills) / total_job_skills * 100), 1) if total_job_skills > 0 else 0.0

    return {
        "matching_skills": matching_skills,
        "missing_skills": missing_skills,
        "additional_candidate_skills": additional_candidate_skills,
        "coverage_percentage": coverage_pct,
        "matched_count": len(matching_skills),
        "total_required_count": total_job_skills
    }
