"""
TalentTrail – Page 1: Job Market Intelligence
Comprehensive Exploratory Data Analysis & Analytics.
Demonstrates FDS Modules 2, 3 & 8.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    apply_plotly_dark_theme, TALENTTRAIL_COLORS
)
from src.exploratory_analysis import (
    compute_descriptive_stats, get_role_distribution,
    get_skill_frequencies, get_monthly_posting_trends, get_salary_by_role
)

inject_custom_css()
init_session_state()

render_page_header(
    title="Job Market Intelligence",
    description="Multi-faceted exploration of job distribution, salary dispersion, experience expectations, and remote work trends.",
    fds_module="FDS Modules 2 & 3"
)

df = st.session_state.get("df_clean", pd.DataFrame())

if df.empty:
    st.warning("No data available. Please load dataset on the Home Dashboard.")
    st.stop()

# --- INTERACTIVE FILTER SIDEBAR / EXPANDER --- #
with st.expander("🔍 Interactive Market Filters & Subsetting", expanded=True):
    f_col1, f_col2, f_col3, f_col4 = st.columns(4)
    
    with f_col1:
        roles_avail = ["All Roles"] + sorted(df["standard_role"].dropna().unique().tolist())
        selected_role = st.selectbox("Role Category", roles_avail, index=0)
        
    with f_col2:
        locs_avail = ["All Locations"] + sorted(df["location_clean"].dropna().unique().tolist())
        selected_loc = st.selectbox("Work Location", locs_avail, index=0)

    with f_col3:
        rem_avail = ["All Work Modes"] + sorted(df["remote_status"].dropna().unique().tolist())
        selected_remote = st.selectbox("Remote Status", rem_avail, index=0)

    with f_col4:
        inds_avail = ["All Industries"] + sorted(df["industry"].dropna().unique().tolist())
        selected_ind = st.selectbox("Industry", inds_avail, index=0)

    f_col5, f_col6 = st.columns(2)
    with f_col5:
        max_exp = float(df["experience_years"].max() if "experience_years" in df.columns else 15.0)
        selected_exp = st.slider("Experience Range (Years)", 0.0, max(1.0, max_exp), (0.0, max_exp), step=0.5)

    with f_col6:
        sal_avail = df["salary_avg_usd"].dropna()
        if not sal_avail.empty:
            min_s, max_s = float(sal_avail.min()), float(sal_avail.max())
            selected_sal = st.slider("Salary Range (USD)", min_s, max_s, (min_s, max_s), step=5000.0)
        else:
            selected_sal = (0.0, 500000.0)

# Apply filters
df_filtered = df.copy()
if selected_role != "All Roles":
    df_filtered = df_filtered[df_filtered["standard_role"] == selected_role]
if selected_loc != "All Locations":
    df_filtered = df_filtered[df_filtered["location_clean"] == selected_loc]
if selected_remote != "All Work Modes":
    df_filtered = df_filtered[df_filtered["remote_status"] == selected_remote]
if selected_ind != "All Industries":
    df_filtered = df_filtered[df_filtered["industry"] == selected_ind]

df_filtered = df_filtered[
    (df_filtered["experience_years"] >= selected_exp[0]) &
    (df_filtered["experience_years"] <= selected_exp[1])
]

if "salary_avg_usd" in df_filtered.columns:
    sal_mask = df_filtered["salary_avg_usd"].isna() | (
        (df_filtered["salary_avg_usd"] >= selected_sal[0]) &
        (df_filtered["salary_avg_usd"] <= selected_sal[1])
    )
    df_filtered = df_filtered[sal_mask]

st.markdown(f"**Showing {len(df_filtered):,} of {len(df):,} job postings matching active filters.**")

# --- CHARTS ROW 1: SALARY & EXPERIENCE DISTRIBUTIONS --- #
c1, c2 = st.columns(2)

with c1:
    st.subheader("💰 Salary Distribution (USD)")
    sal_data = df_filtered["salary_avg_usd"].dropna()
    if not sal_data.empty:
        fig_sal = px.histogram(
            df_filtered,
            x="salary_avg_usd",
            nbins=30,
            marginal="box",
            color_discrete_sequence=["#38bdf8"],
            labels={"salary_avg_usd": "Annual Salary (USD)"}
        )
        st.plotly_chart(apply_plotly_dark_theme(fig_sal), use_container_width=True)
        
        # Rigorous FDS Module 3 Descriptive Metrics
        stats_sal = compute_descriptive_stats(df_filtered, "salary_avg_usd")
        st.caption(
            f"Mean: **${stats_sal.get('mean', 0):,.0f}** | Median: **${stats_sal.get('median', 0):,.0f}** | "
            f"Std Dev: **${stats_sal.get('std_dev', 0):,.0f}** | IQR: **${stats_sal.get('iqr', 0):,.0f}**"
        )
    else:
        st.info("No salary data available in current filtered slice.")

with c2:
    st.subheader("🎓 Experience Expectations")
    exp_data = df_filtered["experience_years"].dropna()
    if not exp_data.empty:
        fig_exp = px.histogram(
            df_filtered,
            x="experience_years",
            nbins=20,
            marginal="box",
            color_discrete_sequence=["#a78bfa"],
            labels={"experience_years": "Years of Experience Required"}
        )
        st.plotly_chart(apply_plotly_dark_theme(fig_exp), use_container_width=True)
        stats_exp = compute_descriptive_stats(df_filtered, "experience_years")
        st.caption(
            f"Mean: **{stats_exp.get('mean', 0)} yrs** | Median: **{stats_exp.get('median', 0)} yrs** | "
            f"Range: **{stats_exp.get('min', 0)} - {stats_exp.get('max', 0)} yrs**"
        )
    else:
        st.info("No experience data available.")

# --- CHARTS ROW 2: WORK MODE & GEOGRAPHY --- #
st.markdown("---")
c3, c4 = st.columns(2)

with c3:
    st.subheader("🌐 Work Mode Breakdown")
    if "remote_status" in df_filtered.columns:
        remote_counts = df_filtered["remote_status"].value_counts().reset_index()
        remote_counts.columns = ["work_mode", "count"]
        fig_pie = px.pie(
            remote_counts,
            names="work_mode",
            values="count",
            hole=0.45,
            color_discrete_sequence=["#38bdf8", "#818cf8", "#34d399"]
        )
        st.plotly_chart(apply_plotly_dark_theme(fig_pie), use_container_width=True)

with c4:
    st.subheader("📍 Job Postings by Top Locations")
    if "location_clean" in df_filtered.columns:
        loc_counts = df_filtered["location_clean"].value_counts().head(8).reset_index()
        loc_counts.columns = ["location", "count"]
        fig_loc = px.bar(
            loc_counts,
            x="count",
            y="location",
            orientation="h",
            text="count",
            color="count",
            color_continuous_scale="Viridis"
        )
        fig_loc.update_layout(yaxis=dict(autorange="reversed"))
        st.plotly_chart(apply_plotly_dark_theme(fig_loc), use_container_width=True)

# --- MONTHLY POSTING TRENDS --- #
st.markdown("---")
st.subheader("📅 Temporal Job Posting Trends")
trends = get_monthly_posting_trends(df_filtered)
if not trends.empty and len(trends) > 1:
    fig_trend = px.line(
        trends,
        x="period",
        y="postings_count",
        markers=True,
        line_shape="spline",
        color_discrete_sequence=["#34d399"],
        labels={"period": "Month", "postings_count": "Job Postings"}
    )
    st.plotly_chart(apply_plotly_dark_theme(fig_trend), use_container_width=True)
else:
    st.info("Insufficient chronological date data in current selection to display monthly trend curve.")

# --- EXPORT DATA --- #
st.markdown("---")
csv_data = df_filtered.to_csv(index=False).encode("utf-8")
st.download_button(
    label="📥 Download Filtered Market Records (CSV)",
    data=csv_data,
    file_name="talenttrail_filtered_market_data.csv",
    mime="text/csv"
)
