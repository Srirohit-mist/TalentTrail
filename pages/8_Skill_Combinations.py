"""
TalentTrail – Page 8: Hidden Skill Combination Detector
Pairwise Skill Co-occurrence, Association Rule Mining (Support, Confidence, Lift),
and Synergistic Salary Impact Evaluation.
Demonstrates FDS Modules 2, 3, 5 & 10.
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
from src.skill_combinations import (
    build_cooccurrence_matrix, compute_association_rules,
    compare_skill_bundle_salaries
)

inject_custom_css()
init_session_state()

render_page_header(
    title="Hidden Skill Combination Detector",
    description="Discover high-synergy skill pairings, association metrics (Support, Confidence, Lift), and comparative salary distributions.",
    fds_module="FDS Modules 2, 3 & 5"
)

df = st.session_state.get("df_clean", pd.DataFrame())

if df.empty or "skill_list" not in df.columns:
    st.warning("Job dataset is empty or skills are unparsed. Please load data on Home Dashboard.")
    st.stop()

# --- CO-OCCURRENCE MATRIX HEATMAP --- #
st.subheader("🔥 Skill Co-occurrence Matrix")
st.caption("Frequencies of top skills appearing simultaneously within the same job specification:")

n_skills_slider = st.slider("Select Top N Frequent Skills for Matrix", 10, 25, 15)
matrix_df, top_skills = build_cooccurrence_matrix(df, top_n_skills=n_skills_slider)

if not matrix_df.empty:
    fig_heatmap = px.imshow(
        matrix_df,
        labels=dict(x="Associated Skill", y="Primary Skill", color="Co-occurrence Count"),
        x=top_skills,
        y=top_skills,
        color_continuous_scale="Viridis",
        aspect="auto"
    )
    fig_heatmap.update_layout(height=520)
    st.plotly_chart(apply_plotly_dark_theme(fig_heatmap), use_container_width=True)

# --- ASSOCIATION RULE MINING --- #
st.markdown("---")
st.subheader("📊 Association Rule Mining (Market Basket Analytics)")
st.caption("Demonstrating FDS Module 5: Support, Confidence, and Lift metrics for directed skill transitions (A ➔ B):")

c_r1, c_r2 = st.columns(2)
with c_r1:
    min_supp = st.slider("Minimum Support Threshold", 0.02, 0.20, 0.05, step=0.01)
with c_r2:
    min_conf = st.slider("Minimum Confidence Threshold", 0.15, 0.80, 0.30, step=0.05)

rules_df = compute_association_rules(df, min_support=min_supp, min_confidence=min_conf, top_n=15)

if not rules_df.empty:
    st.dataframe(
        rules_df[["rule", "cooccurrence_count", "support", "confidence", "lift"]],
        use_container_width=True,
        hide_index=True
    )
    with st.expander("ℹ️ Metric Mathematical Definitions"):
        st.markdown(r"""
        - **Support** $P(A \cap B)$: Fraction of total jobs containing both skill $A$ and skill $B$.
        - **Confidence** $P(B \mid A)$: Probability that a job requiring skill $A$ also mandates skill $B$.
        - **Lift** $\frac{P(A \cap B)}{P(A) \cdot P(B)}$: Ratio of observed co-occurrence over expected independence. $\text{Lift} > 1.0$ indicates strong market affinity.
        """)
else:
    st.info("No association rules found meeting these strict support/confidence thresholds.")

# --- SALARY BUNDLE COMPARISON --- #
st.markdown("---")
st.subheader("💰 Synergistic Compensation Distribution Comparison")
st.caption("Compare median compensation distributions across Skill A alone, Skill B alone, Synergistic Bundle, or Neither:")

col_b1, col_b2 = st.columns(2)
with col_b1:
    pair_a = st.selectbox("Primary Skill (Skill A)", top_skills, index=0)
with col_b2:
    # Default to second skill
    pair_b = st.selectbox("Paired Skill (Skill B)", top_skills, index=1 if len(top_skills) > 1 else 0)

bundle_res = compare_skill_bundle_salaries(df, pair_a, pair_b)

if "error" in bundle_res:
    st.info(bundle_res["error"])
else:
    cohort_data = [
        bundle_res["neither"],
        bundle_res["only_a"],
        bundle_res["only_b"],
        bundle_res["both"]
    ]
    df_cohort = pd.DataFrame(cohort_data)

    fig_cohort = px.bar(
        df_cohort,
        x="cohort",
        y="median",
        color="cohort",
        text=df_cohort["median"].apply(lambda v: f"${v:,.0f}"),
        color_discrete_sequence=["#64748b", "#38bdf8", "#818cf8", "#34d399"],
        labels={"median": "Median Salary (USD)", "cohort": "Skill Cohort"},
        title=f"Median Compensation Across Skill Bundles ({pair_a} vs {pair_b})"
    )
    st.plotly_chart(apply_plotly_dark_theme(fig_cohort), use_container_width=True)

    st.warning(f"⚠️ **Scientific & Ethical Rigor**: {bundle_res['scientific_caution']}")
