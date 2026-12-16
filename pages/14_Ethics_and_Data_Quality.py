"""
TalentTrail – Page 14: Ethics, Privacy and Data Quality
Comprehensive Framework for Responsible AI, Privacy Rights (GDPR), Bias Mitigations,
and Transparent Model Governance.
Demonstrates FDS Module 10 (Ethics and Data Science).
"""

import streamlit as st
import pandas as pd
import numpy as np

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    render_metric_card
)
from src.data_quality import evaluate_data_quality
from database.database import (
    get_user_profile, update_user_profile, delete_user_account,
    get_model_evaluations, hash_password
)

inject_custom_css()
init_session_state()

render_page_header(
    title="Ethics, Privacy & Data Quality",
    description="Responsible AI principles, algorithmic fairness safeguards, privacy rights (GDPR), and comprehensive data governance audits.",
    fds_module="FDS Module 10"
)

df = st.session_state.get("df_clean", pd.DataFrame())
audit = st.session_state.get("data_audit", {})

# --- 10 RESPONSIBLE AI & ETHICS PILLARS --- #
st.subheader("🏛️ The 8 Responsible Data Science Safeguards")

col_e1, col_e2 = st.columns(2)

with col_e1:
    with st.container():
        st.markdown("#### 1. Zero Automated Hiring or Rejection Decisions")
        st.caption("TalentTrail is an educational decision-support platform designed to empower students and seekers. Algorithms must never be utilized to rank, screen out, or auto-reject employment applicants.")

        st.markdown("#### 2. Prohibition of Sensitive Demographic Attributes")
        st.caption("Candidate ranking models strictly exclude protected characteristics: race, gender, religion, age, sexual orientation, disability, and nationality. Vectorization operates strictly over verified technical competencies.")

        st.markdown("#### 3. Ephemeral In-Memory Document Processing")
        st.caption("Resumes uploaded in PDF or TXT format reside exclusively in volatile session RAM and are cleared automatically upon session termination, preventing data hoarding and unintended data leaks.")

        st.markdown("#### 4. Cryptographic Authentication & Salted Hashing")
        st.caption("User credentials are protected using salted SHA-256 cryptographic hashes. Passwords, secrets, and API keys are strictly excluded from source code and version control.")

with col_e2:
    with st.container():
        st.markdown("#### 5. Algorithmic Explainability & Transparency")
        st.caption("Every career match, recommendation, and salary estimate provides plain-language rationale, showing exact matching vs missing skills, feature weights, and empirical error intervals.")

        st.markdown("#### 6. Geographic & Domain Representation Warnings")
        st.caption("Job market distributions reflect online postings from tech hubs (e.g. SF, NY, London, Remote). Compensation figures must not be interpreted as global norms or wage guarantees.")

        st.markdown("#### 7. Integrity Review vs Fraud Distinctions")
        st.caption("Anomalous job listings flagged by heuristics or Isolation Forest are labeled 'Needs Review', never branded as definitive fraud or bad-faith postings without human corroboration.")

        st.markdown("#### 8. User Agency & Candidate Override")
        st.caption("Users retain full interactive agency to correct extraction errors, add unmentioned capabilities, and re-run simulations reflecting their authentic self-concept.")

# --- GDPR DATA PRIVACY & RIGHT TO BE FORGOTTEN --- #
st.markdown("---")
st.subheader("🛡️ Candidate Privacy Controls & Data Deletion (GDPR)")
st.caption("Under GDPR Article 17 (Right to Erasure), candidates may inspect stored metadata and permanently erase all saved career profiles:")

profile = get_user_profile(user_id=1)
if profile:
    c_p1, c_p2 = st.columns(2)
    with c_p1:
        st.markdown(f"**Stored Username:** `{profile.get('full_name')}`")
        st.markdown(f"**Target Role:** `{profile.get('target_role')}`")
        st.markdown(f"**Consent Active:** `{'Yes (Granted)' if profile.get('consent_given') else 'No'}`")
    with c_p2:
        st.markdown(f"**Account Created:** `{profile.get('updated_at')}`")
        st.markdown(f"**Experience Stored:** `{profile.get('experience_years')} years`")

    st.markdown("#### Erase All Persistent Data")
    if st.button("🗑️ Delete My Profile & All History Permanently", type="primary"):
        delete_user_account(user_id=1)
        st.session_state["user_skills"] = []
        st.success("All personal records, skills, saved jobs, and career simulations have been permanently purged from the database.")
        st.rerun()

# --- DATA QUALITY AUDIT REPORT --- #
st.markdown("---")
st.subheader("🔍 Complete Dataset Hygiene & Data Quality Audit")

quality_audit = evaluate_data_quality(df)

q1, q2, q3, q4 = st.columns(4)
with q1:
    render_metric_card("Dataset Health", f"{quality_audit['overall_health_score']}/100", "Composite Score")
with q2:
    render_metric_card("Completeness", f"{quality_audit['completeness_score']}%", "Field non-null rate")
with q3:
    render_metric_card("Uniqueness", f"{quality_audit['uniqueness_score']}%", f"{quality_audit['duplicate_count']} duplicates")
with q4:
    render_metric_card("Validity", f"{quality_audit['validity_score']}%", "Logic verification")

st.markdown("#### Missing Values by Field")
missing_df = pd.DataFrame([
    {"Field": k, "Missing Count": v, "Missing Pct": f"{quality_audit['missing_percentages'].get(k, 0)}%"}
    for k, v in quality_audit["missing_counts"].items()
])
st.dataframe(missing_df, use_container_width=True, hide_index=True)

# Outlier Analysis Table
if quality_audit.get("outliers"):
    st.markdown("#### Outlier Boundaries (IQR & Z-score Methods)")
    out_rows = []
    for col, o_info in quality_audit["outliers"].items():
        out_rows.append({
            "Field": col,
            "Q1": o_info["q1"],
            "Q3": o_info["q3"],
            "IQR": o_info["iqr"],
            "Lower Bound": o_info["lower_bound"],
            "Upper Bound": o_info["upper_bound"],
            "IQR Outliers": o_info["iqr_outlier_count"],
            "Z-Score Outliers (>3σ)": o_info["z_score_outlier_count"]
        })
    st.dataframe(pd.DataFrame(out_rows), use_container_width=True, hide_index=True)

# Audit Log of Pipeline Actions
st.markdown("#### 📜 Automated Preprocessing Actions Taken")
if audit.get("actions_taken"):
    for action in audit["actions_taken"]:
        st.markdown(f"- 🧹 {action}")
else:
    st.caption("Standard preprocessing applied.")
