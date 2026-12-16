"""
TalentTrail – Page 12: Job Description Anomaly Detector
Dual-Tier Quality Auditing: Transparent Heuristic Checks & Isolation Forest Statistical Anomaly Scoring.
Demonstrates FDS Modules 1, 5 & 10.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    render_metric_card, apply_plotly_dark_theme
)
from src.anomaly_detection import detect_job_anomalies

inject_custom_css()
init_session_state()

render_page_header(
    title="Job Description Anomaly Detector",
    description="Automated hygiene and integrity review: Combines transparent heuristic checks with Isolation Forest machine learning anomaly scoring.",
    fds_module="FDS Modules 1, 5 & 10"
)

df = st.session_state.get("df_clean", pd.DataFrame())

if df.empty:
    st.warning("Job dataset is empty. Please load dataset on Home Dashboard.")
    st.stop()

# --- ANOMALY DETECTION CONTROLS --- #
with st.expander("⚙️ Anomaly Detector Parameters & Sensitivity", expanded=False):
    contamination_slider = st.slider("Isolation Forest Expected Contamination Rate", 0.01, 0.15, 0.05, step=0.01)

df_anom, summary = detect_job_anomalies(df, contamination=contamination_slider)

# Top KPIs
a1, a2, a3, a4 = st.columns(4)
with a1:
    render_metric_card("Audited Listings", f"{summary['total_audited']:,}", "Complete dataset")
with a2:
    render_metric_card("Review Flags", f"{summary['flagged_count']:,}", f"{summary['flagged_pct']}% of records")
with a3:
    render_metric_card("Heuristic Only", f"{summary['rule_based_only']:,}", "Transparent rule hits")
with a4:
    render_metric_card("Statistical Only", f"{summary['statistical_only']:,}", "Isolation Forest outliers")

st.warning(f"🛡️ **Important Ethical Review Standard**: {summary['disclaimer']}")

# --- VISUALIZATION: ANOMALY SCORE SCATTER --- #
st.markdown("---")
st.subheader("📊 Statistical Anomaly Distribution")

fig_anom = px.scatter(
    df_anom,
    x="desc_length",
    y="experience_years",
    color="review_status",
    size="anomaly_score",
    hover_data=["job_title", "company", "location_clean", "salary_avg_usd"],
    color_discrete_map={"Standard": "#38bdf8", "Needs Review": "#f87171"},
    labels={"desc_length": "Description Character Length", "experience_years": "Required Experience (Years)"},
    title="Job Postings by Description Length vs Experience (Red = Review Flag)"
)
st.plotly_chart(apply_plotly_dark_theme(fig_anom), use_container_width=True)

# --- DETAILED FLAGGED POSTINGS AUDIT TABLE --- #
st.markdown("---")
st.subheader("📋 Audit Log of Flagged Postings")

filter_choice = st.radio("Display Filter", ["Flagged for Review Only", "All Listings"], horizontal=True)

display_pool = df_anom[df_anom["review_status"] == "Needs Review"] if filter_choice == "Flagged for Review Only" else df_anom

if not display_pool.empty:
    audit_rows = []
    for _, row in display_pool.iterrows():
        flags_text = "; ".join(row["rule_flags"]) if row["rule_flags"] else "Statistical outlier detected by Isolation Forest"
        audit_rows.append({
            "Job ID": row.get("job_id"),
            "Title": row.get("job_title"),
            "Company": row.get("company"),
            "Experience": f"{row.get('experience_years')} yrs",
            "Salary": f"${row.get('salary_avg_usd'):,.0f}" if pd.notna(row.get("salary_avg_usd")) else "Missing",
            "Anomaly Score": row.get("anomaly_score"),
            "Review Reasons": flags_text
        })
    st.dataframe(pd.DataFrame(audit_rows).head(30), use_container_width=True, hide_index=True)
else:
    st.success("No anomalous records detected under the current filters.")
