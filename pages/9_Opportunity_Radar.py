"""
TalentTrail – Page 9: Missed Opportunity Radar
Surfaces High-Compatibility Career Paths Overlooked by Conventional Title Searches.
Demonstrates FDS Modules 2, 4 & 7.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    create_fit_gauge, render_metric_card, apply_plotly_dark_theme
)
from src.missed_opportunities import detect_missed_opportunities

inject_custom_css()
init_session_state()

render_page_header(
    title="Missed Opportunity Radar",
    description="Identifies hidden career options matching your core competencies that you may overlook due to title search bias.",
    fds_module="FDS Modules 2, 4 & 7"
)

df = st.session_state.get("df_clean", pd.DataFrame())
user_skills = st.session_state.get("user_skills", ["Python", "SQL", "Pandas", "Scikit-learn"])
user_exp = st.session_state.get("user_experience", 3.0)

if df.empty:
    st.warning("Job dataset is empty. Please load dataset on Home Dashboard.")
    st.stop()

# --- PREFERRED ROLE CONTROLS --- #
c1, c2 = st.columns([1.5, 1])
with c1:
    roles_list = sorted(df["standard_role"].dropna().unique().tolist())
    preferred_role = st.selectbox("Your Preferred/Conventional Career Target", roles_list, index=0)
with c2:
    exp_slider = st.slider("Years of Experience", 0.0, 15.0, float(user_exp), step=0.5)

radar_res = detect_missed_opportunities(
    df=df,
    user_skills=user_skills,
    preferred_role=preferred_role,
    user_experience=exp_slider,
    top_n=4
)

pref_stats = radar_res.get("preferred_role_stats", {})
overlooked_roles = radar_res.get("overlooked_roles", [])

# --- PREFERRED ROLE BENCHMARK --- #
st.markdown("---")
st.subheader(f"🎯 Baseline Target: {preferred_role}")
k1, k2, k3 = st.columns(3)
with k1:
    render_metric_card("Postings in Market", f"{pref_stats.get('available_postings', 0):,}", "Available positions")
with k2:
    sal_str = f"${pref_stats.get('avg_salary_usd', 0):,.0f}" if pref_stats.get('avg_salary_usd') else "Unspecified"
    render_metric_card("Benchmark Base Salary", sal_str, "Observed average")
with k3:
    render_metric_card("Avg Required Experience", f"{pref_stats.get('avg_experience', 0)} yrs", "Market expectation")

# --- OVERLOOKED OPPORTUNITIES DISCOVERIES --- #
st.markdown("---")
st.subheader("🔭 High-Affinity Overlooked Career Paths")
st.caption("These role domains match your technical stack with high overlap, but use different nomenclature:")

if not overlooked_roles:
    st.info("No alternative overlooked roles found meeting the threshold criteria.")
else:
    for i, role in enumerate(overlooked_roles):
        with st.container():
            st.markdown(f"### {i+1}. {role['role_name']}")
            
            c_f1, c_f2, c_f3, c_f4 = st.columns(4)
            with c_f1:
                st.metric("Compatibility Fit Score", f"{role['fit_score']}%")
            with c_f2:
                st.metric("Skill Coverage", f"{role['skill_coverage_pct']}%")
            with c_f3:
                st.metric("Market Postings Pool", f"{role['available_postings']:,} jobs")
            with c_f4:
                sal_disp = f"${role['avg_salary_usd']:,.0f}" if role['avg_salary_usd'] else "Unspecified"
                st.metric("Average Salary", sal_disp)

            st.info(f"💡 **Why Uncovered**: {role['why_uncovered']}")

            col_m1, col_m2 = st.columns(2)
            with col_m1:
                st.markdown(f"**Your Matching Skills:**")
                st.markdown("".join([f"<span class='skill-pill'>{s}</span>" for s in role["top_matching_skills"]]), unsafe_allow_html=True)
            with col_m2:
                st.markdown(f"**Bridge Skills to Consider:**")
                st.markdown("".join([f"<span class='skill-pill skill-pill-missing'>{s}</span>" for s in role["skills_to_bridge"]]), unsafe_allow_html=True)

            # Sample job listings under this overlooked role
            if role.get("sample_jobs"):
                with st.expander(f"View sample {role['role_name']} listings"):
                    for job in role["sample_jobs"]:
                        st.markdown(f"- **{job['job_title']}** at *{job['company']}* ({job['location']}) — Match Score: **{job['composite_score']}%**")

            st.markdown("---")
