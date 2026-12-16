"""
TalentTrail – Page 6: Skill Gap Analysis
Data-Driven Skill Audit & Prioritized Curriculum Sequence for Target Roles.
Demonstrates FDS Modules 2, 3 & 7.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    create_fit_gauge, render_metric_card, apply_plotly_dark_theme
)
from src.skill_gap import analyze_role_skill_gap

inject_custom_css()
init_session_state()

render_page_header(
    title="Data-Driven Skill Gap Analysis",
    description="Identifies core missing technical competencies and prioritizes learning sequence based on empirical market frequencies.",
    fds_module="FDS Modules 2 & 7"
)

df = st.session_state.get("df_clean", pd.DataFrame())
user_skills = st.session_state.get("user_skills", ["Python", "SQL", "Pandas", "Scikit-learn"])

if df.empty:
    st.warning("Job dataset is empty. Please load dataset on the Home Dashboard.")
    st.stop()

# --- TARGET ROLE SELECTION --- #
roles = sorted(df["standard_role"].dropna().unique().tolist())
target_role = st.selectbox("Select Your Target Career Path", roles, index=0)

gap_res = analyze_role_skill_gap(df, target_role, user_skills)

if "error" in gap_res:
    st.error(gap_res["error"])
    st.stop()

# --- KPI GAUGES & METRICS --- #
g1, g2, g3 = st.columns([1, 1, 1])

with g1:
    st.plotly_chart(create_fit_gauge(gap_res["core_coverage_pct"], f"{target_role} Match"), use_container_width=True)

with g2:
    render_metric_card("Postings Benchmarked", f"{gap_res['postings_count']:,}", f"Active listings for {target_role}")
    render_metric_card("Core Competencies Held", f"{len(gap_res['possessed_skills'])}", "Already validated")

with g3:
    sal_val = f"${gap_res['avg_salary_usd']:,.0f}" if gap_res['avg_salary_usd'] > 0 else "Unspecified"
    render_metric_card("Benchmark Base Pay", sal_val, "Observed category average")
    render_metric_card("Critical Gaps", f"{len(gap_res['missing_core_skills'])}", "High-frequency requirements")

# --- SKILL AUDIT BREAKDOWN --- #
st.markdown("---")
c_left, c_right = st.columns(2)

with c_left:
    st.subheader("✅ Skills You Already Possess")
    if gap_res["possessed_skills"]:
        poss_df = pd.DataFrame(gap_res["possessed_skills"])
        fig_poss = px.bar(
            poss_df,
            x="frequency_pct",
            y="skill",
            orientation="h",
            text=poss_df["frequency_pct"].apply(lambda p: f"{p}%"),
            color="frequency_pct",
            color_continuous_scale="Greens",
            labels={"frequency_pct": "Market Frequency (%)", "skill": "Possessed Skill"}
        )
        fig_poss.update_layout(yaxis=dict(autorange="reversed"), height=300)
        st.plotly_chart(apply_plotly_dark_theme(fig_poss), use_container_width=True)
    else:
        st.info("No matching skills detected for this target role.")

with c_right:
    st.subheader("⚠️ Missing High-Frequency Skills (Critical Gaps)")
    if gap_res["missing_core_skills"]:
        miss_df = pd.DataFrame(gap_res["missing_core_skills"])
        fig_miss = px.bar(
            miss_df,
            x="frequency_pct",
            y="skill",
            orientation="h",
            text=miss_df["frequency_pct"].apply(lambda p: f"{p}%"),
            color="frequency_pct",
            color_continuous_scale="Reds",
            labels={"frequency_pct": "Market Frequency (%)", "skill": "Missing Skill"}
        )
        fig_miss.update_layout(yaxis=dict(autorange="reversed"), height=300)
        st.plotly_chart(apply_plotly_dark_theme(fig_miss), use_container_width=True)
    else:
        st.success("🎉 You possess all high-frequency core skills for this role!")

# --- OPTIONAL / COMPETITIVE ADVANTAGE SKILLS --- #
st.markdown("---")
st.subheader("🌟 Optional & Competitive Advantage Skills")
st.caption("Skills observed in 15% - 45% of postings that offer candidates a competitive edge:")

if gap_res["missing_elective_skills"]:
    elective_html = "".join([
        f"<span class='skill-pill skill-pill-elective'>{s['skill']} ({s['frequency_pct']}%)</span>"
        for s in gap_res["missing_elective_skills"]
    ])
    st.markdown(elective_html, unsafe_allow_html=True)
else:
    st.caption("No additional elective skills categorized.")

# --- RECOMMENDED LEARNING ORDER --- #
st.markdown("---")
st.subheader("📚 Recommended Learning Roadmap")
st.caption("Algorithmically prioritized learning roadmap ranked by empirical market frequency:")

if gap_res["recommended_learning_order"]:
    roadmap_df = pd.DataFrame(gap_res["recommended_learning_order"])[["skill", "frequency_pct", "priority"]]
    roadmap_df.columns = ["Recommended Skill", "Market Requirement (%)", "Priority Tier"]
    st.dataframe(roadmap_df, use_container_width=True, hide_index=True)

st.info(f"💡 {gap_res['disclaimer']}")
