"""
TalentTrail – Page 10: Career Neighbourhood Explorer
Unsupervised Machine Learning Clustering (K-Means & Hierarchical), PCA & t-SNE Projections,
and Inter-Cluster Transition Pathways.
Demonstrates FDS Modules 4, 5 & 6.
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    render_metric_card, apply_plotly_dark_theme, TALENTTRAIL_COLORS
)
from src.clustering import CareerClusterAnalyzer, recommend_role_transitions

inject_custom_css()
init_session_state()

render_page_header(
    title="Career Neighbourhood Explorer",
    description="Unsupervised clustering of job skill spaces with PCA & t-SNE 2D projections, Davies-Bouldin evaluation, and transition bridges.",
    fds_module="FDS Modules 4, 5 & 6"
)

df = st.session_state.get("df_clean", pd.DataFrame())

if df.empty or len(df) < 15:
    st.warning("Insufficient data for clustering. Please load dataset on Home Dashboard.")
    st.stop()

# --- CLUSTERING HYPERPARAMETER CONTROLS --- #
c1, c2, c3 = st.columns(3)
with c1:
    k_slider = st.slider("Number of Clusters (k)", 3, 8, 5)
with c2:
    algo_choice = st.selectbox("Clustering Algorithm", ["K-Means", "Hierarchical (Ward Linkage)"], index=0)
with c3:
    dim_choice = st.selectbox("Dimensionality Reduction Projection", ["PCA (Principal Components)", "t-SNE (Non-linear Manifold)"], index=0)

@st.cache_resource(show_spinner=True)
def run_cluster_analysis(n_clusters: int, method_str: str, data_len: int):
    method = "hierarchical" if "hierarchical" in method_str.lower() else "kmeans"
    analyzer = CareerClusterAnalyzer(n_clusters=n_clusters, random_state=42)
    res = analyzer.fit(df, method=method)
    return analyzer, res

analyzer, cluster_res = run_cluster_analysis(k_slider, algo_choice, len(df))
clustered_df = cluster_res["clustered_df"]
metrics = cluster_res["metrics"]
summaries = cluster_res["cluster_summaries"]

# --- EVALUATION METRICS CARDS --- #
st.subheader("🔬 Cluster Quality & Separation Evaluation")
m1, m2, m3, m4 = st.columns(4)
with m1:
    render_metric_card("Silhouette Score", f"{metrics['silhouette_score']:.3f}", "Higher is better (-1 to +1)")
with m2:
    render_metric_card("Davies-Bouldin Index", f"{metrics['davies_bouldin_index']:.3f}", "Lower is better")
with m3:
    render_metric_card("Calinski-Harabasz", f"{metrics['calinski_harabasz_score']:.1f}", "Variance Ratio Criterion")
with m4:
    var_str = f"{sum(cluster_res['pca_variance'])*100:.1f}%" if "pca_variance" in cluster_res else "N/A"
    render_metric_card("PCA Retained Variance", var_str, "Top 2 Components")

# --- 2D SCATTER PROJECTION (PCA or t-SNE) --- #
st.markdown("---")
st.subheader(f"🗺️ 2D Career Space Projection via {dim_choice}")

x_col = "pca_x" if "pca" in dim_choice.lower() else "tsne_x"
y_col = "pca_y" if "pca" in dim_choice.lower() else "tsne_y"

fig_scatter = px.scatter(
    clustered_df,
    x=x_col,
    y=y_col,
    color="standard_role",
    symbol="cluster",
    hover_data=["job_title", "company", "location_clean", "experience_years", "salary_avg_usd"],
    title=f"Job Postings Clustered into {k_slider} Skill Neighbourhoods",
    labels={x_col: "Dimension 1", y_col: "Dimension 2", "standard_role": "Role Category"},
    color_discrete_sequence=TALENTTRAIL_COLORS
)
fig_scatter.update_traces(marker=dict(size=8, opacity=0.85, line=dict(width=1, color="rgba(0,0,0,0.5)")))
fig_scatter.update_layout(height=520)
st.plotly_chart(apply_plotly_dark_theme(fig_scatter), use_container_width=True)

st.caption("ℹ️ **Scientific Note**: PCA and t-SNE coordinates represent mathematical dimensionality projections of high-dimensional skill spaces; they are visual representations, not direct scalar measures of career quality.")

# --- CLUSTER PROFILES TABLE --- #
st.markdown("---")
st.subheader("📋 Cluster Neighbourhood Profiles & Key Competencies")

for c in summaries:
    with st.expander(f"📍 {c['label']} ({c['size']} jobs — {c['pct_of_total']}% of market)"):
        c_col1, c_col2 = st.columns([1, 1.5])
        with c_col1:
            st.markdown(f"**Dominant Role:** `{c['lead_role']}`")
            st.markdown(f"**Avg Experience Required:** `{c['avg_experience_yrs']} years`")
            sal_text = f"${c['avg_salary_usd']:,.0f}" if c['avg_salary_usd'] > 0 else "Unspecified"
            st.markdown(f"**Average Base Salary:** `{sal_text}`")
        with c_col2:
            st.markdown("**Core Skill Taxonomy:**")
            st.markdown("".join([f"<span class='skill-pill'>{s}</span>" for s in c['top_skills']]), unsafe_allow_html=True)
            st.markdown("**Top Roles Represented:**")
            st.markdown(", ".join([f"{r} ({cnt})" for r, cnt in c['top_roles'].items()]))

# --- CAREER TRANSITIONS & BRIDGES --- #
st.markdown("---")
st.subheader("🌉 Realistic Career Transition Pathways")
st.caption("Algorithmically maps nearest adjacent clusters and highlights the bridge skills required to transition:")

current_target = st.selectbox("Select Your Current Role", sorted(df["standard_role"].dropna().unique().tolist()))
transitions = recommend_role_transitions(current_target, summaries)

if transitions:
    for tr in transitions[:4]:
        with st.container():
            t_col1, t_col2, t_col3 = st.columns([1.5, 1, 1])
            with t_col1:
                st.markdown(f"#### ➔ Transition to: **{tr['target_lead_role']}**")
                st.caption(tr["target_cluster"])
            with t_col2:
                st.metric("Skill Overlap", f"{tr['skill_overlap_pct']}%")
            with t_col3:
                diff_sal = tr["avg_salary_diff_usd"]
                diff_str = f"{diff_sal:+,.0f}" if diff_sal != 0 else "$0"
                st.metric("Avg Salary Delta", diff_str)

            b_left, b_right = st.columns(2)
            with b_left:
                st.markdown("**Shared Core Skills:**")
                st.markdown("".join([f"<span class='skill-pill'>{s}</span>" for s in tr["shared_skills"]]), unsafe_allow_html=True)
            with b_right:
                st.markdown("**Bridge Skills Needed to Transition:**")
                st.markdown("".join([f"<span class='skill-pill skill-pill-missing'>{s}</span>" for s in tr["bridge_skills_needed"]]), unsafe_allow_html=True)
            st.markdown("---")
