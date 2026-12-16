"""
TalentTrail Preprocessing & Normalization Pipeline
Cleans raw job data, normalizes currencies, standardizes titles & skills,
and provides transparent audit logs of dropped or transformed records.
"""

import re
import numpy as np
import pandas as pd
from typing import Dict, List, Tuple, Any, Optional

CURRENCY_TO_USD = {
    "USD": 1.0,
    "EUR": 1.09,
    "GBP": 1.27,
    "CAD": 0.74,
    "AUD": 0.65,
    "INR": 0.012,
    "SGD": 0.75,
    "CHF": 1.13,
    "JPY": 0.0065
}

CANONICAL_SKILL_CASING = {
    "python": "Python",
    "r": "R",
    "sql": "SQL",
    "nosql": "NoSQL",
    "pandas": "Pandas",
    "numpy": "NumPy",
    "scipy": "SciPy",
    "scikit-learn": "Scikit-learn",
    "sklearn": "Scikit-learn",
    "tensorflow": "TensorFlow",
    "pytorch": "PyTorch",
    "keras": "Keras",
    "machine learning": "Machine Learning",
    "deep learning": "Deep Learning",
    "nlp": "NLP",
    "natural language processing": "NLP",
    "computer vision": "Computer Vision",
    "cv": "Computer Vision",
    "statistics": "Statistics",
    "linear algebra": "Linear Algebra",
    "docker": "Docker",
    "kubernetes": "Kubernetes",
    "git": "Git",
    "github": "Git",
    "aws": "AWS",
    "amazon web services": "AWS",
    "gcp": "GCP",
    "google cloud": "GCP",
    "azure": "Azure",
    "microsoft azure": "Azure",
    "apache spark": "Apache Spark",
    "spark": "Apache Spark",
    "kafka": "Kafka",
    "apache kafka": "Kafka",
    "airflow": "Airflow",
    "apache airflow": "Airflow",
    "snowflake": "Snowflake",
    "tableau": "Tableau",
    "power bi": "Power BI",
    "powerbi": "Power BI",
    "excel": "Excel",
    "microsoft excel": "Excel",
    "data analysis": "Data Analysis",
    "data visualization": "Data Visualization",
    "data modeling": "Data Modeling",
    "business intelligence": "Business Intelligence",
    "bi": "Business Intelligence",
    "communication": "Communication",
    "a/b testing": "A/B Testing",
    "ab testing": "A/B Testing",
    "ci/cd": "CI/CD",
    "cicd": "CI/CD",
    "terraform": "Terraform",
    "linux": "Linux",
    "bash": "Bash",
    "fastapi": "FastAPI",
    "flask": "Flask",
    "django": "Django",
    "java": "Java",
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "react": "React",
    "node.js": "Node.js",
    "nodejs": "Node.js",
    "c++": "C++",
    "cpp": "C++",
    "go": "Go",
    "golang": "Go",
    "rest apis": "REST APIs",
    "rest api": "REST APIs",
    "microservices": "Microservices",
    "network security": "Network Security",
    "siem": "SIEM",
    "cryptography": "Cryptography",
    "penetration testing": "Penetration Testing",
    "firewall": "Firewall",
    "incident response": "Incident Response",
    "vulnerability assessment": "Vulnerability Assessment",
    "mlops": "MLOps",
    "huggingface": "HuggingFace",
    "transformers": "Transformers",
    "reinforcement learning": "Reinforcement Learning",
    "gpu optimization": "GPU Optimization",
    "product management": "Product Management",
    "agile": "Agile",
    "scrum": "Agile",
    "jira": "Jira",
    "roadmapping": "Roadmapping",
    "dbt": "dbt",
    "hadoop": "Hadoop",
    "scala": "Scala",
    "postgresql": "PostgreSQL",
    "postgres": "PostgreSQL",
    "mysql": "MySQL",
    "mongodb": "MongoDB"
}

ROLE_CATEGORIES = [
    ("Machine Learning Engineer", [r"machine learning", r"\bml\b", r"mlops", r"applied ml", r"deep learning"]),
    ("AI Research Scientist", [r"research scientist", r"ai research", r"nlp scientist", r"vision researcher"]),
    ("Data Scientist", [r"data scientist", r"data science", r"statistician"]),
    ("Data Engineer", [r"data engineer", r"big data", r"pipeline engineer", r"analytics engineer"]),
    ("Business Intelligence Analyst", [r"business intelligence", r"\bbi\b", r"power bi", r"tableau developer"]),
    ("Data Analyst", [r"data analyst", r"analytics", r"business analyst", r"product analyst"]),
    ("Cloud / DevOps Engineer", [r"devops", r"cloud", r"sre", r"site reliability", r"platform engineer", r"infrastructure"]),
    ("Cybersecurity Analyst", [r"cyber", r"security", r"infosec", r"soc analyst", r"penetration"]),
    ("Software Engineer", [r"software", r"developer", r"backend", r"frontend", r"full stack", r"fullstack", r"engineer"]),
    ("Product Manager - Data & AI", [r"product manager", r"product owner", r"technical product"])
]


def standardize_role_category(title: Optional[str]) -> str:
    """Classifies granular job titles into canonical job categories."""
    if not title or pd.isna(title):
        return "Unspecified"
    
    title_lower = str(title).lower().strip()
    for cat_name, patterns in ROLE_CATEGORIES:
        for p in patterns:
            if re.search(p, title_lower):
                return cat_name
    return "Other Technical"


def clean_skill_string(skills_val: Any) -> Tuple[List[str], str]:
    """
    Parses messy skill strings into a clean deduplicated list and formatted string.
    Handles commas, semicolons, pipes, newlines, and canonical casing.
    """
    if pd.isna(skills_val) or not skills_val:
        return [], ""
    
    # Split by separators
    raw_tokens = re.split(r"[,;|/\n\r]+", str(skills_val))
    cleaned_set = []
    seen = set()

    for token in raw_tokens:
        clean_tok = token.strip()
        if not clean_tok:
            continue
        tok_lower = clean_tok.lower()
        canonical = CANONICAL_SKILL_CASING.get(tok_lower, clean_tok.title())
        if canonical.lower() not in seen:
            seen.add(canonical.lower())
            cleaned_set.append(canonical)

    return cleaned_set, ", ".join(cleaned_set)


def parse_numeric_experience(exp_val: Any) -> float:
    """Extracts a numeric float value for years of experience."""
    if pd.isna(exp_val):
        return 0.0
    if isinstance(exp_val, (int, float)):
        return max(0.0, float(exp_val))
    
    text = str(exp_val).lower().strip()
    # Check range like "3-5" or "3 to 5"
    range_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)", text)
    if range_match:
        low = float(range_match.group(1))
        high = float(range_match.group(2))
        return round((low + high) / 2.0, 1)
    
    # Check single number like "5+ years" or "3 yrs"
    single_match = re.search(r"(\d+(?:\.\d+)?)", text)
    if single_match:
        return round(float(single_match.group(1)), 1)
        
    return 0.0


def normalize_salary_record(row: pd.Series) -> Tuple[Optional[float], Optional[float], Optional[float]]:
    """
    Converts salary min, max to USD using currency rates and calculates midpoint salary.
    """
    sal_min = row.get("salary_min")
    sal_max = row.get("salary_max")
    currency = str(row.get("currency", "USD")).upper().strip()
    
    rate = CURRENCY_TO_USD.get(currency, 1.0)

    try:
        min_usd = float(sal_min) * rate if pd.notna(sal_min) and float(sal_min) > 0 else np.nan
        max_usd = float(sal_max) * rate if pd.notna(sal_max) and float(sal_max) > 0 else np.nan
    except (ValueError, TypeError):
        return np.nan, np.nan, np.nan

    if pd.notna(min_usd) and pd.notna(max_usd):
        if max_usd < min_usd:
            min_usd, max_usd = max_usd, min_usd
        avg_usd = round((min_usd + max_usd) / 2.0, 2)
    elif pd.notna(min_usd):
        avg_usd = min_usd
    elif pd.notna(max_usd):
        avg_usd = max_usd
    else:
        avg_usd = np.nan

    min_usd = round(min_usd, 2) if pd.notna(min_usd) else np.nan
    max_usd = round(max_usd, 2) if pd.notna(max_usd) else np.nan

    return min_usd, max_usd, avg_usd


def preprocess_dataset(df_raw: pd.DataFrame) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Full data processing pipeline with transparent audit tracking:
    - Deduplication
    - Missing value filtering
    - Title standardization
    - Skill parsing & canonicalization
    - Salary conversion to USD
    - Date parsing & temporal feature extraction
    - Experience float parsing
    """
    df = df_raw.copy()
    initial_count = len(df)
    audit: Dict[str, Any] = {
        "initial_rows": initial_count,
        "dropped_duplicates": 0,
        "dropped_missing_title_or_skills": 0,
        "retained_rows": 0,
        "records_with_salary": 0,
        "records_missing_salary": 0,
        "date_parsed_count": 0,
        "actions_taken": []
    }

    # Ensure essential optional columns exist with defaults
    for col in ["experience", "posted_date", "remote_status", "location", "job_description", "salary_min", "salary_max", "currency"]:
        if col not in df.columns:
            df[col] = np.nan

    # 1. Duplicate detection
    # Consider duplicate if job_title, company, and location match
    dup_mask = df.duplicated(subset=["job_title", "company", "location", "skills"], keep="first")
    n_dups = int(dup_mask.sum())
    if n_dups > 0:
        df = df[~dup_mask].copy()
        audit["dropped_duplicates"] = n_dups
        audit["actions_taken"].append(f"Removed {n_dups} duplicate job postings.")

    # 2. Critical missing fields filter (require job_title and skills)
    valid_mask = df["job_title"].notna() & (df["job_title"].astype(str).str.strip() != "") & \
                 df["skills"].notna() & (df["skills"].astype(str).str.strip() != "")
    dropped_invalid = int((~valid_mask).sum())
    if dropped_invalid > 0:
        df = df[valid_mask].copy()
        audit["dropped_missing_title_or_skills"] = dropped_invalid
        audit["actions_taken"].append(f"Dropped {dropped_invalid} records missing job_title or skills.")

    # 3. Standardize Job Categories
    df["standard_role"] = df["job_title"].apply(standardize_role_category)

    # 4. Clean skills
    cleaned_skills_data = [clean_skill_string(val) for val in df["skills"]]
    df["skill_list"] = [item[0] for item in cleaned_skills_data]
    df["skills_clean"] = [item[1] for item in cleaned_skills_data]
    df["skill_count"] = df["skill_list"].apply(len)

    # 5. Salary normalization
    sal_results = [normalize_salary_record(row) for _, row in df.iterrows()]
    df["salary_min_usd"] = [r[0] for r in sal_results]
    df["salary_max_usd"] = [r[1] for r in sal_results]
    df["salary_avg_usd"] = [r[2] for r in sal_results]

    audit["records_with_salary"] = int(df["salary_avg_usd"].notna().sum())
    audit["records_missing_salary"] = int(df["salary_avg_usd"].isna().sum())

    # 6. Experience normalization
    df["experience_years"] = df["experience"].apply(parse_numeric_experience)

    # 7. Date parsing
    df["posted_date_parsed"] = pd.to_datetime(df["posted_date"], errors="coerce")
    valid_dates = df["posted_date_parsed"].notna()
    audit["date_parsed_count"] = int(valid_dates.sum())
    df["posted_year"] = df["posted_date_parsed"].dt.year
    df["posted_month"] = df["posted_date_parsed"].dt.month
    df["posted_year_month"] = df["posted_date_parsed"].dt.to_period("M").astype(str)

    # 8. Location cleaning
    df["location_clean"] = df["location"].astype(str).replace("nan", "Unspecified").str.strip()
    remote_text = df["remote_status"].astype(str).str.lower()
    df["is_remote"] = remote_text.str.contains("remote") | df["location_clean"].str.lower().str.contains("remote")

    # 9. Clean text for descriptions
    df["job_description_clean"] = df["job_description"].astype(str).replace("nan", "").str.strip()

    audit["retained_rows"] = len(df)
    audit["actions_taken"].append(f"Normalized salaries to USD using exchange table. Found {audit['records_with_salary']} records with valid salary.")
    audit["actions_taken"].append(f"Parsed {audit['date_parsed_count']} records with valid dates for temporal analysis.")

    return df, audit
