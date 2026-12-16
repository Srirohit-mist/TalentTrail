"""
TalentTrail – Page 3: Intelligent Career Recommendation
Content-Based Recommendation Engine using TF-IDF and Cosine Similarity with Multi-Factor Ranking.
Demonstrates FDS Module 7 (Recommendation Systems).
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    create_fit_gauge, render_metric_card, apply_plotly_dark_theme
)
from src.recommendation import CareerRecommender, evaluate_recommendation_ranking
from database.database import save_job, get_saved_jobs

inject_custom_css()
init_session_state()

render_page_header(
    title="Intelligent Career Recommendation Engine",
    description="Vectorized content-based matching using TF-IDF and cosine similarity with transparent explainability.",
    fds_module="FDS Module 7"
)

df = st.session_state.get("df_clean", pd.DataFrame())
user_skills = st.session_state.get("user_skills", ["Python", "SQL", "Pandas", "Scikit-learn"])
user_exp = st.session_state.get("user_experience", 3.0)

if df.empty:
    st.warning("Job dataset is empty. Please load dataset on the Home Dashboard.")
    st.stop()

# --- REASONING NOTICE FOR ARCHITECTURE --- #
with st.expander("ℹ️ Recommendation Engine Architecture & Cold-Start Strategy"):
    st.markdown("""
    **Why Content-Based TF-IDF Recommendation is Used:**
    In early-stage and student career platforms, explicit user interaction logs (clicks, applications, ratings) suffer from severe **data sparsity** and the **cold-start problem**. 
    Content-based filtering using TF-IDF vectors derived from verified competencies and job descriptions enables immediate, high-precision matching without requiring thousands of prior user interactions.
    """)

# --- USER PREFERENCE CONTROLS --- #
c_ctrl1, c_ctrl2, c_ctrl3 = st.columns(3)
with c_ctrl1:
    pref_role = st.selectbox(
        "Focus Role (Optional)",
        ["Any Role Category"] + sorted(df["standard_role"].dropna().unique().tolist()),
        index=0
    )
with c_ctrl2:
    exp_slider = st.slider("Your Years of Experience", 0.0, 15.0, float(user_exp), step=0.5)
with c_ctrl3:
    top_n_slider = st.slider("Number of Recommendations", 5, 25, 10)

# Build & query recommender
@st.cache_resource(show_spinner=False)
def get_indexed_recommender(data_version: int):
    rec = CareerRecommender(max_features=250)
    rec.index_jobs(df)
    return rec

recommender = get_indexed_recommender(len(df))

role_query = None if pref_role == "Any Role Category" else pref_role
recs = recommender.recommend_for_profile(
    user_skills=user_skills,
    user_experience=exp_slider,
    preferred_role=role_query,
    top_n=top_n_slider
)

if not recs:
    st.info("No matching roles found matching the specified parameters.")
    st.stop()

# --- RECOMMENDATION CARDS & EXPLAINABILITY --- #
st.subheader(f"🎯 Top {len(recs)} Recommended Career Matches")

for i, job in enumerate(recs):
    with st.container():
        st.markdown(f"### {i+1}. {job['job_title']} — {job['company']}")
        
        c_kpi1, c_kpi2, c_kpi3, c_kpi4 = st.columns(4)
        with c_kpi1:
            st.metric("Composite Fit Score", f"{job['composite_score']}%")
        with c_kpi2:
            st.metric("Skill Overlap", f"{job['skill_coverage_pct']}%")
        with c_kpi3:
            st.metric("Text TF-IDF Similarity", f"{job['similarity_score']}%")
        with c_kpi4:
            sal_display = f"${job['salary_avg_usd']:,.0f}" if pd.notna(job['salary_avg_usd']) else "Unspecified"
            st.metric("Est. Annual Salary", sal_display)

        # Explainability Breakdown
        st.markdown(f"**Location:** `{job['location']}` | **Experience Required:** `{job['experience_required']} years`")
        
        m_col, miss_col = st.columns(2)
        with m_col:
            st.markdown(f"**Matching Skills ({job['matched_count']}):**")
            st.markdown("".join([f"<span class='skill-pill'>{s}</span>" for s in job['matching_skills']]), unsafe_allow_html=True)
        with miss_col:
            st.markdown(f"**Missing Skills to Learn ({job['missing_count']}):**")
            st.markdown("".join([f"<span class='skill-pill skill-pill-missing'>{s}</span>" for s in job['missing_skills'][:6]]), unsafe_allow_html=True)

        st.caption(f"**Description Extract:** {job['job_description_snippet']}")
        
        # Save Job action
        if st.button(f"⭐ Save Job #{job['job_id']}", key=f"save_{job['job_id']}_{i}"):
            save_job(
                user_id=1,
                job_id=str(job["job_id"]),
                job_title=job["job_title"],
                company=job["company"],
                salary_min=job.get("salary_avg_usd"),
                salary_max=job.get("salary_avg_usd"),
                location=job["location"]
            )
            st.success(f"Saved {job['job_title']} to your profile!")

        st.markdown("---")

# --- BENCHMARK EVALUATION TEST --- #
with st.expander("🧪 Recommendation Ranking Benchmark Evaluation (Precision@K & MAP)"):
    st.markdown("""
    Evaluates top-ranked recommendations against simulated target relevance benchmarks.
    Demonstrates **Precision@5**, **Recall@5**, and **Mean Average Precision (MAP)**.
    """)
    mock_relevant = [r["job_id"] for r in recs if r["skill_coverage_pct"] >= 50.0]
    eval_metrics = evaluate_recommendation_ranking(recs, mock_relevant, k=5)
    
    e1, e2, e3 = st.columns(3)
    with e1:
        st.metric("Precision@5", f"{eval_metrics['precision_at_k'] * 100:.1f}%")
    with e2:
        st.metric("Recall@5", f"{eval_metrics['recall_at_k'] * 100:.1f}%")
    with e3:
        st.metric("Average Precision@5", f"{eval_metrics['average_precision_at_k'] * 100:.1f}%")

# Download Report
rec_df = pd.DataFrame(recs)[["job_id", "job_title", "company", "standard_role", "composite_score", "skill_coverage_pct", "location"]]
st.download_button(
    "📥 Export Recommendation Report (CSV)",
    rec_df.to_csv(index=False).encode("utf-8"),
    "talenttrail_career_recommendations.csv",
    "text/csv"
)
