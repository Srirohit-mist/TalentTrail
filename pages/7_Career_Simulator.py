"""
TalentTrail – Page 7: Career Future Simulator (Signature Feature)
What-If Career Simulation Engine: Recalculates market eligibility and role expansion
without modifying the user's authentic baseline profile.
Demonstrates FDS Modules 2, 3, 7 & 10.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    render_metric_card, apply_plotly_dark_theme
)
from src.career_simulator import simulate_skill_impact
from database.database import save_simulation, get_simulations

inject_custom_css()
init_session_state()

render_page_header(
    title="Career Future Simulator",
    description="Simulate the market impact of acquiring hypothetical technical skills. Quantify unlocked roles without modifying your authentic profile.",
    fds_module="Signature Feature (FDS Modules 3 & 7)"
)

df = st.session_state.get("df_clean", pd.DataFrame())
base_skills = st.session_state.get("user_skills", ["Python", "SQL", "Pandas", "Scikit-learn"])

if df.empty:
    st.warning("Job dataset is empty. Please load dataset on the Home Dashboard.")
    st.stop()

# --- BASE PROFILE DISPLAY --- #
st.subheader("👤 Baseline Profile (Remains Unaltered)")
st.caption("Your verified baseline skills:")
base_pills = "".join([f"<span class='skill-pill'>{s}</span>" for s in base_skills])
st.markdown(base_pills, unsafe_allow_html=True)

# --- HYPOTHETICAL SKILL SELECTION --- #
st.markdown("---")
st.subheader("🧪 Design Hypothetical Skill Acquisition Scenario")

# Candidate skills taxonomy
TAXONOMY_CANDIDATES = [
    "PyTorch", "TensorFlow", "Deep Learning", "Docker", "Kubernetes", "AWS", "GCP", "Azure",
    "Apache Spark", "Kafka", "Airflow", "Snowflake", "dbt", "NLP", "Computer Vision",
    "Tableau", "Power BI", "FastAPI", "Terraform", "CI/CD", "Linux", "MLOps", "React"
]
available_to_add = [s for s in TAXONOMY_CANDIDATES if s.lower() not in [b.lower() for b in base_skills]]

col_s1, col_s2 = st.columns([2, 1])
with col_s1:
    selected_hypo = st.multiselect(
        "Select Prospective Skills to Simulate Learning",
        available_to_add,
        default=["PyTorch", "Docker", "AWS"] if len(available_to_add) >= 3 else available_to_add[:2]
    )
with col_s2:
    threshold_slider = st.slider("Job Qualification Threshold (%)", 30.0, 80.0, 50.0, step=5.0)

sim_name = st.text_input("Simulation Scenario Name", value=f"Scenario: +{', '.join(selected_hypo[:3])}")

if st.button("🚀 Run Career Market Simulation", use_container_width=True):
    if not selected_hypo:
        st.warning("Please select at least one hypothetical skill to simulate.")
        st.stop()

    sim_res = simulate_skill_impact(
        df=df,
        base_skills=base_skills,
        hypothetical_skills=selected_hypo,
        match_threshold_pct=threshold_slider
    )
    
    # Persist simulation to SQLite
    top_gained = [r["role"] for r in sim_res["role_deltas"] if r["gained_jobs"] > 0][:5]
    save_simulation(
        user_id=1,
        name=sim_name,
        base_skills=base_skills,
        added_skills=selected_hypo,
        orig_matches=sim_res["original_matches"],
        sim_matches=sim_res["simulated_matches"],
        top_gained=top_gained
    )

    st.markdown("---")
    st.subheader(f"📊 Simulation Results: {sim_name}")

    # Top KPI comparison cards
    k1, k2, k3, k4 = st.columns(4)
    with k1:
        render_metric_card("Original Matches", f"{sim_res['original_matches']:,}", f"@ {threshold_slider}% threshold")
    with k2:
        render_metric_card("Simulated Matches", f"{sim_res['simulated_matches']:,}", f"{sim_res['pct_increase']:+0.1f}% reach")
    with k3:
        render_metric_card("Newly Unlocked Jobs", f"+{sim_res['delta_matches']:,}", "Eligible positions")
    with k4:
        render_metric_card("Market Coverage Gain", f"+{sim_res['coverage_gain_pct']}%", f"{sim_res['avg_base_coverage_pct']}% → {sim_res['avg_sim_coverage_pct']}%")

    # Visualizing Role-by-Role Gains
    st.markdown("#### 📈 Job Market Reach by Career Domain (Before vs After)")
    if sim_res["role_deltas"]:
        delta_df = pd.DataFrame(sim_res["role_deltas"])
        fig_delta = go.Figure()
        fig_delta.add_trace(go.Bar(
            name="Baseline Eligible",
            x=delta_df["role"],
            y=delta_df["base_matching_jobs"],
            marker_color="#818cf8"
        ))
        fig_delta.add_trace(go.Bar(
            name="Hypothetical Eligible",
            x=delta_df["role"],
            y=delta_df["simulated_matching_jobs"],
            marker_color="#34d399"
        ))
        fig_delta.update_layout(
            barmode="group",
            title="Eligible Postings Count by Job Category",
            xaxis_title="Role Category",
            yaxis_title="Eligible Postings Count",
            height=380
        )
        st.plotly_chart(apply_plotly_dark_theme(fig_delta), use_container_width=True)

    # Attribution Breakdown
    st.markdown("#### 🔍 Isolated Skill Impact Attribution")
    st.caption("Quantifies how many additional jobs each added skill unlocks individually:")
    attr_df = pd.DataFrame(sim_res["skill_attribution"])
    fig_attr = px.bar(
        attr_df,
        x="isolated_jobs_unlocked",
        y="skill",
        orientation="h",
        text="isolated_jobs_unlocked",
        color="isolated_jobs_unlocked",
        color_continuous_scale="Purples",
        labels={"isolated_jobs_unlocked": "Unlocked Positions", "skill": "Added Skill"}
    )
    fig_attr.update_layout(yaxis=dict(autorange="reversed"), height=250)
    st.plotly_chart(apply_plotly_dark_theme(fig_attr), use_container_width=True)

    st.info(f"🛡️ **Responsible AI Notice**: {sim_res['disclaimer']}")

# --- HISTORICAL SIMULATION LOGS --- #
st.markdown("---")
st.subheader("📜 Past Simulation Experiments (SQLite Persistent Log)")
sim_history = get_simulations(user_id=1)
if sim_history:
    hist_table = []
    for s in sim_history:
        hist_table.append({
            "Scenario Name": s["simulation_name"],
            "Added Skills": ", ".join(s["added_skills"]),
            "Baseline Matches": s["original_matches"],
            "Simulated Matches": s["simulated_matches"],
            "Jobs Gained": f"+{s['delta_matches']}",
            "Top Unlocked Roles": ", ".join(s["top_gained_roles"]),
            "Timestamp": s["created_at"]
        })
    st.dataframe(pd.DataFrame(hist_table), use_container_width=True, hide_index=True)
else:
    st.caption("No past simulations recorded in database yet.")
