"""
TalentTrail – Page 11: Learning ROI Calculator
Quantifies Educational Effort vs Expanded Job Opportunity Access.
Demonstrates FDS Modules 2, 3 & 10.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    create_fit_gauge, render_metric_card, apply_plotly_dark_theme
)
from src.learning_roi import calculate_learning_roi

inject_custom_css()
init_session_state()

render_page_header(
    title="Learning ROI & Effort Calculator",
    description="Evaluate the marginal career market reach unlocked per hour of study effort without misleading financial promises.",
    fds_module="FDS Modules 2, 3 & 10"
)

df = st.session_state.get("df_clean", pd.DataFrame())
user_skills = st.session_state.get("user_skills", ["Python", "SQL", "Pandas", "Scikit-learn"])

if df.empty:
    st.warning("Job dataset is empty. Please load dataset on Home Dashboard.")
    st.stop()

# --- INPUT CONFIGURATION --- #
c1, c2 = st.columns([1.2, 1])

with c1:
    role_options = sorted(df["standard_role"].dropna().unique().tolist())
    target_role = st.selectbox("Target Career Domain", role_options, index=0)
    
    # Skills to learn multi-select
    all_known_skills = [
        "PyTorch", "TensorFlow", "Deep Learning", "Docker", "Kubernetes", "AWS", "GCP", "Azure",
        "Apache Spark", "Kafka", "Airflow", "Snowflake", "dbt", "NLP", "Computer Vision",
        "Tableau", "Power BI", "FastAPI", "Terraform", "CI/CD", "Linux", "MLOps"
    ]
    candidate_skills = [s for s in all_known_skills if s.lower() not in [u.lower() for u in user_skills]]
    skills_to_learn = st.multiselect(
        "Select Competencies You Are Considering Learning",
        candidate_skills,
        default=["PyTorch", "Docker"] if len(candidate_skills) >= 2 else candidate_skills[:1]
    )

with c2:
    est_hours = st.number_input("Estimated Study Effort (Total Hours)", min_value=10.0, max_value=600.0, value=80.0, step=10.0)
    qual_thresh = st.slider("Job Qualification Coverage Threshold (%)", 30.0, 75.0, 50.0, step=5.0)

if not skills_to_learn:
    st.info("Select at least one skill to calculate education accessibility impact.")
    st.stop()

roi_res = calculate_learning_roi(
    df=df,
    current_skills=user_skills,
    target_role=target_role,
    candidate_skills_to_learn=skills_to_learn,
    estimated_learning_hours=est_hours,
    qualification_threshold_pct=qual_thresh
)

# --- RESULTS SUMMARY --- #
st.markdown("---")
st.subheader("📊 Education Impact & Opportunity Expansion")

r1, r2, r3, r4 = st.columns(4)
with r1:
    render_metric_card("Target Fit Gain", f"+{roi_res['coverage_gain_pct']}%", f"{roi_res['current_target_coverage_pct']}% → {roi_res['projected_target_coverage_pct']}%")
with r2:
    render_metric_card("New Jobs Unlocked", f"+{roi_res['additional_jobs_unlocked']:,}", f"{roi_res['percentage_job_pool_expansion']:+0.1f}% total expansion")
with r3:
    render_metric_card("Reach / 10 Hours", f"+{roi_res['efficiency_metrics']['jobs_unlocked_per_10_study_hours']} jobs", "Marginal efficiency")
with r4:
    render_metric_card("Coverage Gain / 10h", f"+{roi_res['efficiency_metrics']['target_coverage_gain_per_10_study_hours']}%", "Rate of learning gain")

# Visual comparison
c_v1, c_v2 = st.columns(2)
with c_v1:
    comp_df = pd.DataFrame([
        {"Stage": "Current Skills", "Target Role Coverage (%)": roi_res["current_target_coverage_pct"]},
        {"Stage": "After Learning", "Target Role Coverage (%)": roi_res["projected_target_coverage_pct"]}
    ])
    fig_cov = px.bar(
        comp_df,
        x="Stage",
        y="Target Role Coverage (%)",
        color="Stage",
        text=comp_df["Target Role Coverage (%)"].apply(lambda v: f"{v}%"),
        color_discrete_sequence=["#818cf8", "#34d399"]
    )
    fig_cov.update_layout(height=320)
    st.plotly_chart(apply_plotly_dark_theme(fig_cov), use_container_width=True)

with c_v2:
    job_pool_df = pd.DataFrame([
        {"Pool": "Eligible Jobs Before", "Count": roi_res["market_eligible_jobs_before"]},
        {"Pool": "Eligible Jobs After", "Count": roi_res["market_eligible_jobs_after"]}
    ])
    fig_pool = px.bar(
        job_pool_df,
        x="Pool",
        y="Count",
        color="Pool",
        text=job_pool_df["Count"].apply(lambda v: f"{v:,} jobs"),
        color_discrete_sequence=["#64748b", "#38bdf8"]
    )
    fig_pool.update_layout(height=320)
    st.plotly_chart(apply_plotly_dark_theme(fig_pool), use_container_width=True)

if roi_res["newly_unlocked_roles"]:
    st.markdown("#### 🌟 Newly Unlocked Career Categories Across Market")
    unlocked_html = "".join([f"<span class='skill-pill'>{r}</span>" for r in roi_res["newly_unlocked_roles"]])
    st.markdown(unlocked_html, unsafe_allow_html=True)

st.warning(f"🛡️ **Responsible AI Notice**: {roi_res['ethical_boundary']}")
