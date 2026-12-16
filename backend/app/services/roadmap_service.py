"""
TalentTrail Personalized Career Roadmap Service
Generates structured milestones, recommended projects, and timeline estimates.
"""

from typing import Dict, Any, List
from backend.app.services.recommendation_service import skill_gap_service

ROLE_PROJECT_BLUEPRINTS = {
    "Data Scientist": [
        {"title": "End-to-End Customer Churn Predictor", "tech": "Python, Scikit-learn, FastAPI", "desc": "Build feature pipeline, train gradient-boosted trees, and serve REST inference endpoint."},
        {"title": "Multi-Modal Sentiment Analysis Engine", "tech": "PyTorch, Transformers, HuggingFace", "desc": "Fine-tune pre-trained transformer on customer reviews and deploy container on AWS."}
    ],
    "Machine Learning Engineer": [
        {"title": "Production MLOps Pipeline & Drift Monitor", "tech": "Docker, MLflow, Prometheus, PyTorch", "desc": "Deploy real-time deep learning microservice with automated data drift alerts."},
        {"title": "Distributed Embedding Search Engine", "tech": "FastAPI, Milvus/Qdrant, Docker", "desc": "Build high-throughput similarity search service for image/text embeddings."}
    ],
    "Data Engineer": [
        {"title": "Real-time Streaming Analytics Pipeline", "tech": "Apache Spark, Kafka, Docker", "desc": "Ingest live event stream, compute rolling window aggregates, and write to PostgreSQL."},
        {"title": "Cloud Lakehouse Data Warehouse", "tech": "Snowflake, dbt, Airflow", "desc": "Design star-schema dimensional warehouse with automated DAG orchestration."}
    ],
    "Data Analyst": [
        {"title": "Executive Business KPI Intelligence Dashboard", "tech": "Tableau / Power BI, SQL", "desc": "Model sales conversion funnels and build interactive stakeholder views with DAX."},
        {"title": "Cohort Retention & Revenue Cohort Analysis", "tech": "Python, Pandas, Seaborn", "desc": "Perform statistical survival analysis and visualize multi-period user retention curves."}
    ]
}


def generate_personalized_roadmap(current_skills: List[str], target_role: str,
                                  weekly_hours: float = 10.0) -> Dict[str, Any]:
    gap = skill_gap_service(target_role, current_skills)
    missing_core = gap.get("missing_core_skills", [])
    missing_elective = gap.get("missing_elective_skills", [])

    milestones = []
    week_counter = 1

    # Stage 1: Core foundational missing requirements
    for item in missing_core[:4]:
        skill = item["skill"]
        hours = 25.0
        weeks = max(1, round(hours / max(1.0, weekly_hours)))
        milestones.append({
            "id": f"m_{len(milestones) + 1}",
            "stage": "Core Requirement",
            "skill": skill,
            "title": f"Master {skill} Essentials & Core Architecture",
            "description": f"Learn foundational concepts and apply {skill} in standalone practical exercises.",
            "estimated_hours": hours,
            "duration_weeks": weeks,
            "week_start": week_counter,
            "week_end": week_counter + weeks - 1,
            "completed": False
        })
        week_counter += weeks

    # Stage 2: Capstone practical application
    blueprint_options = ROLE_PROJECT_BLUEPRINTS.get(target_role, [
        {"title": f"Production {target_role} Capstone System", "tech": "Python, SQL, Cloud", "desc": "Build an end-to-end portfolio project demonstrating core market requirements."}
    ])
    for proj in blueprint_options:
        hours = 35.0
        weeks = max(1, round(hours / max(1.0, weekly_hours)))
        milestones.append({
            "id": f"m_{len(milestones) + 1}",
            "stage": "Portfolio Milestone",
            "skill": proj["tech"],
            "title": proj["title"],
            "description": proj["desc"],
            "estimated_hours": hours,
            "duration_weeks": weeks,
            "week_start": week_counter,
            "week_end": week_counter + weeks - 1,
            "completed": False
        })
        week_counter += weeks

    # Stage 3: Competitive elective skills
    for item in missing_elective[:2]:
        skill = item["skill"]
        hours = 15.0
        weeks = max(1, round(hours / max(1.0, weekly_hours)))
        milestones.append({
            "id": f"m_{len(milestones) + 1}",
            "stage": "Competitive Edge",
            "skill": skill,
            "title": f"Integrate {skill} for Advanced Differentiation",
            "description": f"Enhance portfolio by incorporating {skill} to stand out from average applicants.",
            "estimated_hours": hours,
            "duration_weeks": weeks,
            "week_start": week_counter,
            "week_end": week_counter + weeks - 1,
            "completed": False
        })
        week_counter += weeks

    return {
        "target_role": target_role,
        "total_estimated_weeks": max(4, week_counter - 1),
        "milestones": milestones,
        "suggested_projects": blueprint_options,
        "disclaimer": "Timeline estimates represent structured learning suggestions and do not guarantee hiring outcomes."
    }
