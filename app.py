"""
TalentTrail – Intelligent Career Discovery, Skill Intelligence and Job Market Prediction System
Main Application Entrypoint & Page 1: Home Dashboard & Dataset Ingestion
Demonstrates FDS Modules 1, 2, 3 & 10.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
import os

from src.ui_components import (
    inject_custom_css, init_session_state, render_metric_card,
    render_page_header, apply_plotly_dark_theme, TALENTTRAIL_COLORS
)
from src.data_loader import load_dataset_from_csv, load_sample_dataset
from src.preprocessing import preprocess_dataset
from src.data_quality import evaluate_data_quality
from src.exploratory_analysis import compute_overview_kpis, get_skill_frequencies, get_role_distribution
from database.database import log_dataset_metadata, init_db

# Streamlit Page Config
st.set_page_config(
    page_title="TalentTrail | Career & Market Intelligence",
    page_icon="🧭",
    layout="wide",
    initial_sidebar_state="expanded"
)

inject_custom_css()
init_session_state()
init_db()

# --- SIDEBAR: GLOBAL DATASET CONTROLS & PROFILE --- #
with st.sidebar:
    st.markdown("## 🧭 TalentTrail Intelligence")
    st.caption("Foundations of Data Science Platform")
    
    st.markdown("---")
    st.markdown("### 📂 Dataset Source")
    
    source_choice = st.radio(
        "Active Data Source",
        ["Default Demonstration Data", "Upload Custom CSV"],
        index=0 if st.session_state.get("is_synthetic", True) else 1
    )

    if source_choice == "Default Demonstration Data":
        if st.button("Reload Demonstration Dataset", use_container_width=True):
            raw_df, stats = load_sample_dataset()
            df_clean, audit = preprocess_dataset(raw_df)
            st.session_state["df_raw"] = raw_df
            st.session_state["df_clean"] = df_clean
            st.session_state["data_audit"] = audit
            st.session_state["dataset_stats"] = stats
            st.session_state["is_synthetic"] = True
            st.success("Demonstration dataset loaded.")
            st.rerun()

    elif source_choice == "Upload Custom CSV":
        uploaded_file = st.file_uploader("Upload Job Postings CSV", type=["csv"])
        if uploaded_file is not None:
            try:
                raw_df, mapping, stats = load_dataset_from_csv(uploaded_file)
                df_clean, audit = preprocess_dataset(raw_df)
                st.session_state["df_raw"] = raw_df
                st.session_state["df_clean"] = df_clean
                st.session_state["data_audit"] = audit
                st.session_state["dataset_stats"] = stats
                st.session_state["is_synthetic"] = False
                
                # Log upload metadata
                log_dataset_metadata(
                    filename=uploaded_file.name,
                    total_rows=len(raw_df),
                    valid_rows=len(df_clean),
                    invalid_rows=len(raw_df) - len(df_clean),
                    columns_detected=list(raw_df.columns),
                    data_source="user_csv"
                )
                st.success(f"Uploaded & preprocessed {len(df_clean)} valid records.")
            except Exception as e:
                st.error(f"Error loading CSV: {e}")

    st.markdown("---")
    st.markdown("### 👤 Active User Profile")
    st.markdown(f"**Target Role:** `{st.session_state.get('user_role', 'Data Scientist')}`")
    st.markdown(f"**Experience:** `{st.session_state.get('user_experience', 3.0)} years`")
    
    skills = st.session_state.get("user_skills", [])
    st.markdown(f"**Confirmed Skills ({len(skills)}):**")
    skills_html = "".join([f"<span class='skill-pill'>{s}</span>" for s in skills[:8]])
    st.markdown(skills_html, unsafe_allow_html=True)
    if len(skills) > 8:
        st.caption(f"...and {len(skills) - 8} more in Analyzer")

    st.markdown("---")
    st.info("💡 **Academic Notice**: All predictions and recommendations are statistical estimates based on empirical dataset patterns, never guarantees.")

# --- MAIN HOME DASHBOARD --- #
df_clean = st.session_state.get("df_clean", pd.DataFrame())
audit = st.session_state.get("data_audit", {})
is_synth = st.session_state.get("is_synthetic", True)

render_page_header(
    title="TalentTrail Home Dashboard",
    description="High-level overview of global job market records, demand distributions, and dataset health audit.",
    fds_module="FDS Modules 1, 2 & 3"
)

# Labeling synthetic or real dataset clearly
if is_synth:
    st.warning("⚠️ **Dataset Notice**: Currently exploring a **Synthetic Demonstration Dataset** generated for academic evaluation. Not live real-time market data.")
else:
    st.success("✅ **Dataset Notice**: User-provided custom dataset loaded.")

# Top KPIs Row
kpis = compute_overview_kpis(df_clean)

col1, col2, col3, col4, col5 = st.columns(5)
with col1:
    render_metric_card("Total Job Records", f"{kpis['total_jobs']:,}", f"{audit.get('dropped_duplicates', 0)} duplicates purged")
with col2:
    render_metric_card("Unique Roles", f"{kpis['unique_roles']:,}", "Across tech domains")
with col3:
    render_metric_card("Companies Tracked", f"{kpis['unique_companies']:,}", "Global employers")
with col4:
    render_metric_card("Tracked Skills", f"{kpis['tracked_skills']:,}", "In taxonomy")
with col5:
    render_metric_card("Salary Coverage", f"{kpis['salary_coverage_pct']}%", f"${kpis['avg_salary_usd']:,.0f} USD mean")

st.markdown("#### 📖 Statistical Indicator Explanations")
with st.expander("ℹ️ How to interpret these dashboard metrics"):
    st.markdown("""
    - **Total Job Records**: Verified unique job postings retained after automated deduplication and cleaning.
    - **Unique Roles & Companies**: Cardinality of distinct professional job titles and recruiting organizations represented.
    - **Tracked Skills**: Union of all canonical technical competencies, tools, and libraries parsed across job specifications.
    - **Salary Coverage**: Proportion of listings containing explicit numerical base salary ranges normalized to annual USD.
    - **Mean vs Median Salary**: The mean reflects total market averages, while the median provides a robust midpoint resistant to outlier skew.
    """)

# Charts Row 1: Role Distribution & Most Demanded Skills
c_left, c_right = st.columns([1, 1])

with c_left:
    st.subheader("📊 Top Job Roles by Frequency")
    df_roles = get_role_distribution(df_clean, top_n=8)
    if not df_roles.empty:
        fig_roles = px.bar(
            df_roles,
            x="count",
            y="role",
            orientation="h",
            text="count",
            color="count",
            color_continuous_scale="Purples",
            labels={"count": "Postings Count", "role": "Job Category"}
        )
        fig_roles.update_layout(yaxis=dict(autorange="reversed"), height=360)
        st.plotly_chart(apply_plotly_dark_theme(fig_roles), use_container_width=True)
    else:
        st.info("No role data available.")

with c_right:
    st.subheader("🔥 Top 10 Most Demanded Skills")
    df_skills = get_skill_frequencies(df_clean, top_n=10)
    if not df_skills.empty:
        fig_skills = px.bar(
            df_skills,
            x="percentage",
            y="skill",
            orientation="h",
            text=df_skills["percentage"].apply(lambda p: f"{p}%"),
            color="percentage",
            color_continuous_scale="Blues",
            labels={"percentage": "Adoption Rate (%)", "skill": "Technical Skill"}
        )
        fig_skills.update_layout(yaxis=dict(autorange="reversed"), height=360)
        st.plotly_chart(apply_plotly_dark_theme(fig_skills), use_container_width=True)
    else:
        st.info("No skill data available.")

# Data Quality Audit Section
st.markdown("---")
st.subheader("🛡️ Dataset Quality & Hygiene Audit")

quality_res = evaluate_data_quality(df_clean)

q1, q2, q3, q4 = st.columns(4)
with q1:
    render_metric_card("Composite Health", f"{quality_res['overall_health_score']}/100", "Quality Score")
with q2:
    render_metric_card("Completeness", f"{quality_res['completeness_score']}%", "Non-null values")
with q3:
    render_metric_card("Uniqueness", f"{quality_res['uniqueness_score']}%", f"{quality_res['duplicate_count']} dups")
with q4:
    render_metric_card("Validity", f"{quality_res['validity_score']}%", "Schema compliance")

if quality_res["issues"]:
    st.warning("⚠️ **Data Audit Findings**:\n- " + "\n- ".join(quality_res["issues"]))
else:
    st.success("✅ **Clean Audit**: No schema violations, negative experiences, or duplicate records detected in the active view.")

# Quick Navigation Buttons to key modules
st.markdown("---")
st.markdown("### 🚀 Fast Navigation")
n1, n2, n3, n4 = st.columns(4)
with n1:
    st.info("🎯 **Resume Analyzer**\nUpload your PDF resume to extract skills and detect gaps.")
with n2:
    st.info("💡 **Career Recommendations**\nFind matching job postings with TF-IDF similarity.")
with n3:
    st.info("🔮 **Career Future Simulator**\nSimulate how adding skills expands market reach.")
with n4:
    st.info("💰 **Salary Prediction Engine**\nEstimate compensation with ML regression intervals.")
