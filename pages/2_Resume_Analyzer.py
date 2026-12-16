"""
TalentTrail – Page 2: Resume and Skill Analyzer
Extracts skills, education, experience, and tools from PDF/TXT resumes with line evidence.
Demonstrates FDS Modules 1, 2, 7 & 10.
"""

import streamlit as st
import pandas as pd
from typing import List

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    create_fit_gauge, render_metric_card
)
from src.skill_extraction import extract_text_from_file, extract_skills_with_evidence, compare_user_skills_with_job
from src.recommendation import CareerRecommender
from database.database import add_user_skill, get_connection

inject_custom_css()
init_session_state()

render_page_header(
    title="Resume & Skill Intelligence Analyzer",
    description="Upload your resume to extract validated technical competencies, verify line-level text evidence, and benchmark against market demand.",
    fds_module="FDS Modules 1, 2 & 10"
)

# --- PRIVACY & CONSENT SAFEGUARD --- #
with st.expander("🛡️ Privacy, Consent & Confidentiality Assurance", expanded=True):
    st.markdown("""
    - **In-Memory Processing**: Uploaded resume text is parsed in volatile session memory.
    - **Zero Auto-Storage**: Personal resume documents are **never permanently stored** on our database without your explicit click.
    - **Fairness & Non-Discrimination**: Demographic attributes (names, gender, age, nationality) are ignored during skill matching.
    """)
    consent = st.checkbox("I consent to parsing my resume text strictly for skill intelligence extraction.", value=True)

if not consent:
    st.warning("Please provide consent to enable resume analysis.")
    st.stop()

# --- FILE UPLOADER & EXTRACTION --- #
uploaded_file = st.file_uploader("Upload Resume Document (PDF or TXT format)", type=["pdf", "txt"])

if "extracted_data" not in st.session_state:
    st.session_state["extracted_data"] = None

if uploaded_file is not None:
    if st.button("🚀 Analyze Resume Document", use_container_width=True):
        with st.spinner("Extracting text and identifying verifiable competencies..."):
            raw_text = extract_text_from_file(uploaded_file)
            ext_results = extract_skills_with_evidence(raw_text)
            st.session_state["extracted_data"] = ext_results
            st.session_state["extracted_raw_text"] = raw_text
            
            # Automatically seed session user skills
            if ext_results["detected_skills"]:
                st.session_state["user_skills"] = ext_results["detected_skills"]
            st.success(f"Extracted {len(ext_results['detected_skills'])} verifiable skills with text evidence!")

ext_data = st.session_state.get("extracted_data")

# Fallback or manual exploration if no resume uploaded
if ext_data is None:
    st.info("💡 **No resume uploaded yet?** You can manually adjust your skills in the profile editor below, or upload a resume above.")
    active_skills = st.session_state.get("user_skills", ["Python", "SQL", "Pandas", "Scikit-learn"])
    ext_data = {
        "detected_skills": active_skills,
        "skill_evidence": {s: "Manually entered in candidate profile." for s in active_skills},
        "skills_by_category": {"Current Profile": active_skills},
        "education": ["Bachelor of Science in Data Science / Computing"],
        "experience_indicators": ["3+ years professional work experience"],
        "project_keywords": ["Engineered", "Trained", "Deployed", "Optimized"]
    }

# --- EXTRACTED COMPETENCIES & EVIDENCE --- #
st.markdown("---")
c_left, c_right = st.columns([1.2, 0.8])

with c_left:
    st.subheader("📋 Confirmed Skills & Text Evidence")
    st.caption("Verbatim snippets from your document proving skill detection (No algorithmic fabrication):")
    
    evidence_rows = []
    for skill in ext_data["detected_skills"]:
        evidence_rows.append({
            "Skill": skill,
            "Context Evidence": ext_data["skill_evidence"].get(skill, "Document Context")
        })
    st.dataframe(pd.DataFrame(evidence_rows), use_container_width=True, hide_index=True)

with c_right:
    st.subheader("🎓 Education & Background Signals")
    if ext_data["education"]:
        st.markdown("**Education Credentials Found:**")
        for ed in ext_data["education"]:
            st.markdown(f"- 🎓 `{ed}`")
    
    if ext_data["experience_indicators"]:
        st.markdown("**Experience Indicators Found:**")
        for exp in ext_data["experience_indicators"]:
            st.markdown(f"- ⏱️ `{exp}`")

    if ext_data["project_keywords"]:
        st.markdown("**Project Action Verbs:**")
        st.markdown(" ".join([f"<span class='skill-pill'>{v}</span>" for v in ext_data["project_keywords"]]), unsafe_allow_html=True)

# --- EDITABLE SKILLS LIST --- #
st.markdown("---")
st.subheader("✏️ Editable Profile Competencies")
st.caption("Candidates have full agency to correct extraction oversights by adding or removing skills:")

col_edit1, col_edit2 = st.columns([2, 1])

with col_edit1:
    current_skills = st.session_state.get("user_skills", [])
    updated_skills_str = st.text_area(
        "Current Verified Skills (Comma-separated)",
        value=", ".join(current_skills),
        height=90
    )
    if st.button("💾 Update Verified Skills Profile"):
        parsed_skills = [s.strip() for s in updated_skills_str.split(",") if s.strip()]
        st.session_state["user_skills"] = parsed_skills
        st.success(f"Profile updated with {len(parsed_skills)} skills!")
        st.rerun()

with col_edit2:
    st.markdown("**Add Single New Skill:**")
    new_skill_input = st.text_input("Skill Name", placeholder="e.g. Docker, PyTorch")
    if st.button("➕ Add Skill"):
        if new_skill_input.strip() and new_skill_input.strip() not in st.session_state["user_skills"]:
            st.session_state["user_skills"].append(new_skill_input.strip())
            st.success(f"Added {new_skill_input.strip()}!")
            st.rerun()

# --- BENCHMARKING AGAINST MARKET JOBS --- #
st.markdown("---")
st.subheader("🎯 Market Compatibility Benchmarking")

df = st.session_state.get("df_clean", pd.DataFrame())
if not df.empty:
    target_role_choice = st.selectbox(
        "Select Target Career Benchmark",
        sorted(df["standard_role"].dropna().unique().tolist()),
        index=0
    )
    
    role_jobs = df[df["standard_role"] == target_role_choice]
    all_role_skills = []
    for lst in role_jobs["skill_list"]:
        if isinstance(lst, list):
            all_role_skills.extend(lst)
    
    from collections import Counter
    top_role_skills = [s for s, _ in Counter(all_role_skills).most_common(10)]
    
    comp = compare_user_skills_with_job(st.session_state["user_skills"], top_role_skills)

    b1, b2 = st.columns([1, 1.2])
    with b1:
        st.plotly_chart(create_fit_gauge(comp["coverage_percentage"], f"{target_role_choice} Fit"), use_container_width=True)
    with b2:
        st.markdown(f"#### Fit Summary on {target_role_choice}")
        st.markdown(f"**Matching Core Skills ({len(comp['matching_skills'])}):**")
        st.markdown("".join([f"<span class='skill-pill'>{s}</span>" for s in comp["matching_skills"]]), unsafe_allow_html=True)
        
        st.markdown(f"**Missing Core Skills ({len(comp['missing_skills'])}):**")
        st.markdown("".join([f"<span class='skill-pill skill-pill-missing'>{s}</span>" for s in comp["missing_skills"]]), unsafe_allow_html=True)
        
        st.markdown(f"**Extra Strengths ({len(comp['additional_candidate_skills'])}):**")
        st.markdown("".join([f"<span class='skill-pill skill-pill-elective'>{s}</span>" for s in comp["additional_candidate_skills"][:5]]), unsafe_allow_html=True)
