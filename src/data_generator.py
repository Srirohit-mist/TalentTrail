"""
TalentTrail Synthetic Dataset Generator
Generates a realistic, diverse demonstration dataset for academic exploration and testing.
Clearly labeled as synthetic demonstration data.
"""

import os
import random
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import List, Dict

ROLE_TEMPLATES = {
    "Data Scientist": {
        "titles": ["Data Scientist", "Senior Data Scientist", "Lead Data Scientist", "Associate Data Scientist", "Staff Data Scientist"],
        "industry": ["Technology", "Fintech", "Healthcare", "E-commerce", "Consulting"],
        "core_skills": ["Python", "Machine Learning", "SQL", "Statistics", "Pandas", "Scikit-learn"],
        "elective_skills": ["R", "Deep Learning", "TensorFlow", "PyTorch", "NLP", "Tableau", "Docker", "Git", "A/B Testing", "Big Data", "AWS"],
        "base_salary": (1400000, 2800000),
        "exp_range": (1, 8),
        "desc_template": "Looking for a talented {title} to build predictive models, run statistical experiments, and extract actionable insights from large multi-modal datasets."
    },
    "Machine Learning Engineer": {
        "titles": ["Machine Learning Engineer", "Senior ML Engineer", "MLOps Engineer", "Applied ML Scientist", "Lead ML Engineer"],
        "industry": ["Technology", "Autonomous Systems", "Fintech", "E-commerce", "AI & Robotics"],
        "core_skills": ["Python", "Machine Learning", "PyTorch", "TensorFlow", "Docker", "Git", "MLOps"],
        "elective_skills": ["Kubernetes", "AWS", "CI/CD", "Deep Learning", "FastAPI", "C++", "SQL", "Computer Vision", "HuggingFace", "Linux"],
        "base_salary": (1600000, 3500000),
        "exp_range": (2, 9),
        "desc_template": "Seeking an experienced {title} to design, train, deploy, and monitor scalable deep learning and machine learning pipelines in production."
    },
    "Data Analyst": {
        "titles": ["Data Analyst", "Senior Data Analyst", "Business Data Analyst", "Junior Data Analyst", "Product Analyst"],
        "industry": ["Retail", "Fintech", "Healthcare", "Marketing", "Technology"],
        "core_skills": ["SQL", "Excel", "Tableau", "Power BI", "Data Analysis", "Communication"],
        "elective_skills": ["Python", "R", "Statistics", "Data Visualization", "Google Analytics", "A/B Testing", "ETL", "Jira"],
        "base_salary": (700000, 1500000),
        "exp_range": (0, 6),
        "desc_template": "We are looking for a detailed {title} to create executive dashboards, analyze business KPI trends, and translate business questions into data-driven insights."
    },
    "Data Engineer": {
        "titles": ["Data Engineer", "Senior Data Engineer", "Big Data Engineer", "Cloud Data Engineer", "Lead Data Engineer"],
        "industry": ["Technology", "Fintech", "Telecom", "Media", "Logistics"],
        "core_skills": ["Python", "SQL", "Apache Spark", "Airflow", "Kafka", "Data Modeling"],
        "elective_skills": ["Snowflake", "AWS", "GCP", "PostgreSQL", "Docker", "Kubernetes", "dbt", "Hadoop", "Scala", "ETL"],
        "base_salary": (1400000, 3000000),
        "exp_range": (2, 8),
        "desc_template": "Join our infrastructure group as a {title} building robust streaming and batch data pipelines, data warehouses, and resilient data lakes."
    },
    "Business Intelligence Analyst": {
        "titles": ["BI Analyst", "BI Developer", "Senior BI Analyst", "Analytics Engineer"],
        "industry": ["Fintech", "Consulting", "E-commerce", "Manufacturing"],
        "core_skills": ["Power BI", "SQL", "Tableau", "Data Modeling", "Excel", "DAX"],
        "elective_skills": ["Python", "ETL", "Snowflake", "Data Warehousing", "Communication", "Reporting"],
        "base_salary": (800000, 1800000),
        "exp_range": (1, 6),
        "desc_template": "Seeking a {title} to build self-serve analytics solutions, data semantic models, and cross-functional operational dashboards."
    },
    "Software Engineer": {
        "titles": ["Software Engineer", "Senior Software Engineer", "Backend Engineer", "Full Stack Developer", "Python Developer"],
        "industry": ["Technology", "Internet", "SaaS", "Fintech"],
        "core_skills": ["Python", "Java", "JavaScript", "Git", "REST APIs", "SQL"],
        "elective_skills": ["Docker", "Kubernetes", "React", "Node.js", "AWS", "CI/CD", "TypeScript", "Microservices", "Linux", "PostgreSQL"],
        "base_salary": (1200000, 2700000),
        "exp_range": (1, 8),
        "desc_template": "Looking for a versatile {title} to design high-throughput microservices, maintain API integrations, and write maintainable, tested software."
    },
    "Cloud / DevOps Engineer": {
        "titles": ["DevOps Engineer", "Cloud Architect", "Site Reliability Engineer", "Platform Engineer", "Cloud Engineer"],
        "industry": ["Cloud Computing", "Technology", "Financial Services", "Gaming"],
        "core_skills": ["AWS", "Docker", "Kubernetes", "Linux", "Terraform", "CI/CD"],
        "elective_skills": ["Python", "GCP", "Azure", "Ansible", "Bash", "Prometheus", "Git", "Networking", "Security"],
        "base_salary": (1500000, 3200000),
        "exp_range": (3, 10),
        "desc_template": "Seeking a dedicated {title} to automate cloud infrastructure, maintain zero-downtime deployment pipelines, and ensure infrastructure resilience."
    },
    "Cybersecurity Analyst": {
        "titles": ["Cybersecurity Analyst", "Information Security Specialist", "Security Engineer", "SOC Analyst"],
        "industry": ["Fintech", "Banking", "Healthcare", "Government", "Technology"],
        "core_skills": ["Network Security", "Linux", "Python", "SIEM", "Incident Response"],
        "elective_skills": ["Penetration Testing", "Cryptography", "Firewall", "Wireshark", "Compliance", "Cloud Security", "Vulnerability Assessment"],
        "base_salary": (1000000, 2200000),
        "exp_range": (1, 7),
        "desc_template": "Join our security team as a {title} monitoring threat intelligence, investigating security incidents, and performing vulnerability remediation."
    },
    "AI Research Scientist": {
        "titles": ["AI Research Scientist", "Research Engineer", "NLP Scientist", "Computer Vision Researcher"],
        "industry": ["AI Research", "Biotech", "Autonomous Vehicles", "Academia & Tech"],
        "core_skills": ["Python", "PyTorch", "Deep Learning", "Mathematics", "Machine Learning", "Research"],
        "elective_skills": ["NLP", "Computer Vision", "Transformers", "Reinforcement Learning", "C++", "HuggingFace", "GPU Optimization"],
        "base_salary": (2500000, 5500000),
        "exp_range": (3, 10),
        "desc_template": "We are seeking a creative {title} to advance the frontier of deep generative models, multimodal learning, and publish novel foundational architectures."
    },
    "Product Manager - Data & AI": {
        "titles": ["Technical Product Manager", "Data Product Manager", "AI Product Manager", "Product Owner"],
        "industry": ["Technology", "Fintech", "HealthTech", "E-commerce"],
        "core_skills": ["Product Management", "Data Analysis", "Agile", "SQL", "Roadmapping", "Communication"],
        "elective_skills": ["Machine Learning", "A/B Testing", "User Research", "Python", "Jira", "Strategy", "KPI Tracking"],
        "base_salary": (1800000, 4000000),
        "exp_range": (3, 9),
        "desc_template": "Looking for a high-impact {title} to bridge data science and user experience, prioritizing machine learning product features and roadmap strategy."
    }
}

COMPANIES = [
    "Flipkart", "Swiggy", "Zomato", "Razorpay", "CRED", "Jio Platforms", "PhonePe",
    "Paytm", "Meesho", "Zerodha", "Tata Consultancy Services (TCS)", "Infosys", "Wipro",
    "Google India", "Microsoft India", "Amazon India", "Walmart Global Tech India",
    "Adobe India", "Uber India", "Ola", "Groww", "InMobi", "HCLTech", "Tech Mahindra", "Zepto"
]

LOCATIONS = [
    ("Bengaluru, Karnataka", "INR", 1.25),
    ("Hyderabad, Telangana", "INR", 1.15),
    ("Pune, Maharashtra", "INR", 1.05),
    ("Mumbai, Maharashtra", "INR", 1.20),
    ("Delhi NCR (Gurgaon / Noida)", "INR", 1.18),
    ("Chennai, Tamil Nadu", "INR", 1.00),
    ("Kolkata, West Bengal", "INR", 0.90),
    ("Ahmedabad, Gujarat", "INR", 0.88),
    ("Remote (India)", "INR", 1.10)
]

EMPLOYMENT_TYPES = ["Full-time", "Full-time", "Full-time", "Contract", "Part-time", "Internship"]
REMOTE_STATUSES = ["Remote", "Hybrid", "On-site"]


def generate_synthetic_dataset(n_samples: int = 1200, random_seed: int = 42) -> pd.DataFrame:
    """
    Generates a realistic synthetic job postings dataset with temporal dates and intentional edge cases.
    """
    random.seed(random_seed)
    np.random.seed(random_seed)

    records: List[Dict] = []
    start_date = datetime(2024, 1, 1)
    end_date = datetime(2026, 4, 30)
    delta_days = (end_date - start_date).days

    role_keys = list(ROLE_TEMPLATES.keys())

    for i in range(1, n_samples + 1):
        job_id = f"JOB-{i:05d}"
        role_key = random.choice(role_keys)
        template = ROLE_TEMPLATES[role_key]

        title = random.choice(template["titles"])
        company = random.choice(COMPANIES)
        loc_tuple = random.choice(LOCATIONS)
        location_name = loc_tuple[0]
        currency = loc_tuple[1]
        loc_multiplier = loc_tuple[2]

        industry = random.choice(template["industry"])
        exp = round(random.uniform(template["exp_range"][0], template["exp_range"][1]), 1)
        
        # Senior roles adjust experience upwards
        if "Senior" in title or "Lead" in title or "Staff" in title:
            exp = max(exp, round(random.uniform(5.0, 11.0), 1))
        elif "Junior" in title or "Internship" in title:
            exp = min(exp, round(random.uniform(0.0, 2.5), 1))

        # Skills: pick all core + 2 to 5 elective skills
        n_elective = random.randint(2, min(5, len(template["elective_skills"])))
        selected_electives = random.sample(template["elective_skills"], n_elective)
        combined_skills = list(set(template["core_skills"] + selected_electives))
        random.shuffle(combined_skills)
        skills_str = ", ".join(combined_skills)

        # Base salary adjusted for experience and location
        exp_factor = 1.0 + (exp * 0.05)
        base_low, base_high = template["base_salary"]
        sal_min = int(base_low * loc_multiplier * exp_factor * random.uniform(0.92, 1.05))
        sal_max = int(base_high * loc_multiplier * exp_factor * random.uniform(0.98, 1.15))
        if sal_max < sal_min:
            sal_max = sal_min + random.randint(15000, 35000)

        # Currency conversion factors (base salaries are calibrated in INR)
        if currency == "INR":
            pass  # Already calibrated in INR (e.g. ₹7L to ₹55L)
        elif currency == "CAD":
            sal_min = int(sal_min * 0.016)
            sal_max = int(sal_max * 0.016)
        elif currency == "GBP":
            sal_min = int(sal_min * 0.0095)
            sal_max = int(sal_max * 0.0095)
        elif currency == "EUR":
            sal_min = int(sal_min * 0.011)
            sal_max = int(sal_max * 0.011)
        elif currency == "USD":
            sal_min = int(sal_min * 0.012)
            sal_max = int(sal_max * 0.012)

        # Dates - distribution over 2024 to early 2026
        random_days = random.randint(0, delta_days)
        post_date = (start_date + timedelta(days=random_days)).strftime("%Y-%m-%d")

        emp_type = random.choice(EMPLOYMENT_TYPES)
        remote_stat = "Remote" if location_name == "Remote" else random.choice(REMOTE_STATUSES)
        desc = template["desc_template"].format(title=title) + f" Core tech includes {', '.join(combined_skills[:4])}."

        record = {
            "job_id": job_id,
            "job_title": title,
            "company": company,
            "location": location_name,
            "industry": industry,
            "skills": skills_str,
            "salary_min": sal_min,
            "salary_max": sal_max,
            "currency": currency,
            "experience": exp,
            "job_description": desc,
            "employment_type": emp_type,
            "posted_date": post_date,
            "remote_status": remote_stat
        }
        records.append(record)

    df = pd.DataFrame(records)

    # Introduce deliberate controlled edge cases for data quality audit & cleaning tests
    # 1. Missing salary in ~2.5% of records
    missing_sal_idx = np.random.choice(df.index, size=int(0.025 * n_samples), replace=False)
    df.loc[missing_sal_idx, "salary_min"] = np.nan
    df.loc[missing_sal_idx, "salary_max"] = np.nan

    # 2. Duplicate entries (~1.5%)
    dup_idx = np.random.choice(df.index[:200], size=int(0.015 * n_samples), replace=False)
    dup_rows = df.loc[dup_idx].copy()
    df = pd.concat([df, dup_rows], ignore_index=True)

    # 3. Inconsistent spacing/casing in ~2% of skills & locations
    noisy_idx = np.random.choice(df.index, size=int(0.02 * len(df)), replace=False)
    for idx in noisy_idx:
        val = str(df.loc[idx, "skills"])
        df.loc[idx, "skills"] = val.lower() if random.random() > 0.5 else "  " + val + " ,  "

    return df


if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
    os.makedirs(out_dir, exist_ok=True)
    df_sample = generate_synthetic_dataset(1200)
    out_path = os.path.join(out_dir, "sample_jobs.csv")
    df_sample.to_csv(out_path, index=False)
    print(f"Generated sample dataset with {len(df_sample)} records at: {out_path}")
