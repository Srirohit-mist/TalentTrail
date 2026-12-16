"""
TalentTrail – Page 13: Advanced Analytics Dashboard
High-Dimensional Visualizations, Interactive Network Graphs, Facet Grids,
and Multidimensional Correlation Explorations.
Demonstrates FDS Modules 8 & 9 (Data Visualization & Advanced Visualization).
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go

from src.ui_components import (
    inject_custom_css, init_session_state, render_page_header,
    create_network_graph, apply_plotly_dark_theme, TALENTTRAIL_COLORS
)
from src.exploratory_analysis import compute_correlations
from src.feature_engineering import compute_pca_reduction

inject_custom_css()
init_session_state()

render_page_header(
    title="Advanced Analytics & Visualizations",
    description="Multivariate facet grids, interactive career skill network graphs, correlation heatmaps, and PCA manifold projections.",
    fds_module="FDS Modules 8 & 9"
)

df = st.session_state.get("df_clean", pd.DataFrame())

if df.empty:
    st.warning("Job dataset is empty. Please load dataset on Home Dashboard.")
    st.stop()

# --- TAB NAVIGATION FOR RICH VISUALS --- #
tab_net, tab_facet, tab_box, tab_corr, tab_pca = st.tabs([
    "🕸️ Career Skill Network",
    "🔲 Multivariate Facet Grids",
    "📦 Salary & Experience Boxplots",
    "🔥 Correlation Heatmap",
    "🪐 PCA 2D/3D Dimensionality"
])

# --- TAB 1: INTERACTIVE NETWORK GRAPH --- #
with tab_net:
    st.subheader("🕸️ Interactive Career & Skill Network Map")
    st.caption("Visual representation of market co-occurrence topologies (inspired by The Professional Map):")
    net_fig = create_network_graph(df)
    st.plotly_chart(net_fig, use_container_width=True)

# --- TAB 2: FACET GRIDS --- #
with tab_facet:
    st.subheader("🔲 Facet Grid: Salary vs Experience Across Roles")
    st.caption("Multivariate conditioning demonstrates FDS Module 9 Facet Grids:")
    
    valid_sal = df.dropna(subset=["salary_avg_usd", "standard_role", "experience_years"])
    # Pick top 6 roles
    top_roles = valid_sal["standard_role"].value_counts().head(6).index.tolist()
    facet_subset = valid_sal[valid_sal["standard_role"].isin(top_roles)]

    fig_facet = px.scatter(
        facet_subset,
        x="experience_years",
        y="salary_avg_usd",
        color="remote_status",
        facet_col="standard_role",
        facet_col_wrap=3,
        hover_data=["job_title", "company", "location_clean"],
        labels={"experience_years": "Experience (Yrs)", "salary_avg_usd": "Salary (USD)"},
        color_discrete_sequence=TALENTTRAIL_COLORS,
        height=620
    )
    st.plotly_chart(apply_plotly_dark_theme(fig_facet), use_container_width=True)

# --- TAB 3: SALARY BOXPLOTS --- #
with tab_box:
    st.subheader("📦 Salary Dispersion by Role Category")
    st.caption("Revealing median, IQR, and dispersion without outlier assumption bias:")
    
    fig_box = px.box(
        valid_sal,
        x="standard_role",
        y="salary_avg_usd",
        color="standard_role",
        points="outliers",
        labels={"standard_role": "Role Category", "salary_avg_usd": "Salary (USD)"},
        color_discrete_sequence=TALENTTRAIL_COLORS
    )
    fig_box.update_layout(xaxis=dict(tickangle=-30), height=480, showlegend=False)
    st.plotly_chart(apply_plotly_dark_theme(fig_box), use_container_width=True)

# --- TAB 4: CORRELATION HEATMAP --- #
with tab_corr:
    st.subheader("🔥 Pearson Correlation Matrix")
    st.caption("Evaluating linear dependency among salary, required experience, and skill count:")
    
    corr_df = compute_correlations(df)
    if not corr_df.empty:
        fig_corr = px.imshow(
            corr_df,
            text_auto=True,
            color_continuous_scale="RdBu_r",
            zmin=-1,
            zmax=1,
            labels=dict(color="Pearson r")
        )
        st.plotly_chart(apply_plotly_dark_theme(fig_corr), use_container_width=True)
    else:
        st.info("Insufficient numeric features for correlation matrix.")

# --- TAB 5: PCA PROJECTION --- #
with tab_pca:
    st.subheader("🪐 Principal Component Analysis (PCA)")
    st.caption("Demonstrating high-dimensional linear dimensionality reduction (FDS Module 4):")
    
    from sklearn.feature_extraction.text import TfidfVectorizer
    vec = TfidfVectorizer(max_features=50, stop_words="english")
    X_tfidf = vec.fit_transform(df["skills_clean"].fillna("")).toarray()
    
    pca_res = compute_pca_reduction(X_tfidf, n_components=3)
    coords = pca_res["coords"]
    
    df_pca = pd.DataFrame({
        "PC1": coords[:, 0],
        "PC2": coords[:, 1],
        "PC3": coords[:, 2] if coords.shape[1] > 2 else 0,
        "Role": df["standard_role"]
    })
    
    fig_pca_3d = px.scatter_3d(
        df_pca,
        x="PC1",
        y="PC2",
        z="PC3",
        color="Role",
        opacity=0.8,
        color_discrete_sequence=TALENTTRAIL_COLORS,
        title=f"3D PCA Projection (Cumulative Variance Explained: {pca_res['cumulative_variance']*100:.1f}%)"
    )
    fig_pca_3d.update_layout(height=580)
    st.plotly_chart(apply_plotly_dark_theme(fig_pca_3d), use_container_width=True)
    
    st.caption(f"ℹ️ **Method Limitation**: {pca_res['limitations']}")
