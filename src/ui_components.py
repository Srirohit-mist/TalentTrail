"""
TalentTrail Premium UI Components & Visual Design System
Inspired by modern intelligence dashboards: glowing metric cards, interactive Plotly themes,
skill gauges, network graph renderers, and responsive layouts.
"""

import streamlit as st
import plotly.express as px
import plotly.graph_objects as go
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional
from src.data_loader import load_sample_dataset
from src.preprocessing import preprocess_dataset

# Custom Plotly Palette
TALENTTRAIL_COLORS = ["#38bdf8", "#818cf8", "#34d399", "#f472b6", "#fbbf24", "#a78bfa", "#f87171", "#2dd4bf"]


def inject_custom_css():
    """Injects high-end modern CSS styling into the Streamlit application."""
    st.markdown("""
    <style>
    /* Global Container Adjustments */
    .block-container {
        padding-top: 1.8rem;
        padding-bottom: 3rem;
        max-width: 95% !important;
    }
    
    /* Sleek Dark Theme Typography & Card styling */
    .metric-card {
        background: linear-gradient(135deg, rgba(30, 41, 59, 0.85), rgba(15, 23, 42, 0.95));
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        padding: 1.25rem 1.5rem;
        margin-bottom: 1rem;
        box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.35);
        transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .metric-card:hover {
        border-color: rgba(56, 189, 248, 0.4);
        transform: translateY(-2px);
    }
    .metric-title {
        font-size: 0.82rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #94a3b8;
        margin-bottom: 0.35rem;
    }
    .metric-value {
        font-size: 1.85rem;
        font-weight: 700;
        color: #f8fafc;
        line-height: 1.2;
    }
    .metric-delta {
        font-size: 0.80rem;
        color: #34d399;
        margin-top: 0.35rem;
        font-weight: 500;
    }
    
    /* Skill Badge Pills */
    .skill-pill {
        display: inline-block;
        padding: 0.25rem 0.65rem;
        margin: 0.2rem 0.2rem;
        border-radius: 9999px;
        font-size: 0.78rem;
        font-weight: 600;
        background: rgba(56, 189, 248, 0.12);
        color: #38bdf8;
        border: 1px solid rgba(56, 189, 248, 0.25);
    }
    .skill-pill-missing {
        background: rgba(248, 113, 113, 0.12);
        color: #f87171;
        border: 1px solid rgba(248, 113, 113, 0.25);
    }
    .skill-pill-elective {
        background: rgba(251, 191, 36, 0.12);
        color: #fbbf24;
        border: 1px solid rgba(251, 191, 36, 0.25);
    }

    /* Section Banner */
    .module-banner {
        background: linear-gradient(90deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%);
        border-left: 4px solid #6366f1;
        padding: 1rem 1.4rem;
        border-radius: 8px;
        margin-bottom: 1.5rem;
    }
    .module-banner h3 {
        margin: 0;
        font-size: 1.2rem;
        color: #f8fafc;
    }
    .module-banner p {
        margin: 0.3rem 0 0 0;
        font-size: 0.85rem;
        color: #94a3b8;
    }

    /* FDS Tag */
    .fds-badge {
        display: inline-block;
        background: rgba(99, 102, 241, 0.2);
        color: #a5b4fc;
        padding: 0.2rem 0.5rem;
        border-radius: 4px;
        font-size: 0.72rem;
        font-weight: 600;
        margin-left: 0.5rem;
        border: 1px solid rgba(99, 102, 241, 0.3);
    }
    </style>
    """, unsafe_allow_html=True)


def init_session_state():
    """Initializes global session state with preprocessed demonstration data."""
    if "df_clean" not in st.session_state or st.session_state["df_clean"] is None:
        raw_df, stats = load_sample_dataset()
        df_clean, audit = preprocess_dataset(raw_df)
        st.session_state["df_raw"] = raw_df
        st.session_state["df_clean"] = df_clean
        st.session_state["data_audit"] = audit
        st.session_state["dataset_stats"] = stats
        st.session_state["is_synthetic"] = stats.get("is_synthetic", True)

    if "user_skills" not in st.session_state:
        st.session_state["user_skills"] = ["Python", "SQL", "Pandas", "Scikit-learn", "Git", "Machine Learning"]

    if "user_role" not in st.session_state:
        st.session_state["user_role"] = "Data Scientist"

    if "user_experience" not in st.session_state:
        st.session_state["user_experience"] = 3.0


def render_metric_card(title: str, value: Any, delta: Optional[str] = None):
    """Renders a styled metric card."""
    delta_html = f"<div class='metric-delta'>{delta}</div>" if delta else ""
    st.markdown(f"""
    <div class='metric-card'>
        <div class='metric-title'>{title}</div>
        <div class='metric-value'>{value}</div>
        {delta_html}
    </div>
    """, unsafe_allow_html=True)


def render_page_header(title: str, description: str, fds_module: str):
    """Renders standardized page header with FDS Module attribution."""
    st.markdown(f"""
    <div class='module-banner'>
        <h3>{title} <span class='fds-badge'>{fds_module}</span></h3>
        <p>{description}</p>
    </div>
    """, unsafe_allow_html=True)


def create_fit_gauge(score: float, title: str = "Role Fit Score") -> go.Figure:
    """Generates an aesthetic circular radial gauge (like Image 4)."""
    fig = go.Figure(go.Indicator(
        mode="gauge+number",
        value=score,
        domain={'x': [0, 1], 'y': [0, 1]},
        title={'text': title, 'font': {'size': 18, 'color': "#f8fafc"}},
        number={'suffix': "/100", 'font': {'size': 32, 'color': "#38bdf8"}},
        gauge={
            'axis': {'range': [0, 100], 'tickwidth': 1, 'tickcolor': "#475569"},
            'bar': {'color': "#38bdf8", 'thickness': 0.28},
            'bgcolor': "rgba(30, 41, 59, 0.4)",
            'borderwidth': 2,
            'bordercolor': "#334155",
            'steps': [
                {'range': [0, 40], 'color': "rgba(239, 68, 68, 0.2)"},
                {'range': [40, 70], 'color': "rgba(234, 179, 8, 0.2)"},
                {'range': [70, 100], 'color': "rgba(52, 211, 153, 0.2)"}
            ]
        }
    ))
    fig.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font={'color': "#f8fafc", 'family': "sans-serif"},
        height=240,
        margin=dict(l=20, r=20, t=30, b=20)
    )
    return fig


def apply_plotly_dark_theme(fig: go.Figure) -> go.Figure:
    """Applies unified dark theme and sleek typography to Plotly figures."""
    fig.update_layout(
        template="plotly_dark",
        paper_bgcolor="rgba(15, 23, 42, 0.8)",
        plot_bgcolor="rgba(30, 41, 59, 0.5)",
        font=dict(color="#cbd5e1", family="Inter, system-ui, sans-serif"),
        margin=dict(l=40, r=30, t=50, b=40),
        legend=dict(
            bgcolor="rgba(15, 23, 42, 0.7)",
            bordercolor="rgba(255, 255, 255, 0.1)",
            borderwidth=1
        )
    )
    fig.update_xaxes(gridcolor="rgba(255, 255, 255, 0.06)", zerolinecolor="rgba(255, 255, 255, 0.1)")
    fig.update_yaxes(gridcolor="rgba(255, 255, 255, 0.06)", zerolinecolor="rgba(255, 255, 255, 0.1)")
    return fig


def create_network_graph(df: pd.DataFrame, max_nodes: int = 40) -> go.Figure:
    """
    Creates an interactive Career & Skill Network Graph (inspired by Image 2 - The Professional Map).
    Nodes represent job roles and key skills, with weighted edges denoting co-occurrence strength.
    """
    from collections import Counter
    # Get top roles and top skills
    role_col = "standard_role" if "standard_role" in df.columns else "job_title"
    top_roles = df[role_col].value_counts().head(8).index.tolist()
    
    skill_counter = Counter()
    for lst in df["skill_list"]:
        if isinstance(lst, list):
            skill_counter.update(lst)
    top_skills = [s for s, _ in skill_counter.most_common(20)]

    # Layout nodes in circular / clustered 2D layout
    nodes = []
    # Roles at inner circle
    n_roles = len(top_roles)
    for i, role in enumerate(top_roles):
        angle = (2 * np.pi * i) / n_roles
        r = 1.0
        x = r * np.cos(angle)
        y = r * np.sin(angle)
        nodes.append({
            "name": role,
            "type": "Role",
            "x": x,
            "y": y,
            "size": 28,
            "color": "#818cf8"
        })

    # Skills at outer circle with slight random jitter
    n_skills = len(top_skills)
    for i, skill in enumerate(top_skills):
        angle = (2 * np.pi * i) / n_skills
        r = 2.2 + (i % 2) * 0.3
        x = r * np.cos(angle)
        y = r * np.sin(angle)
        nodes.append({
            "name": skill,
            "type": "Skill",
            "x": x,
            "y": y,
            "size": 18,
            "color": "#38bdf8"
        })

    nodes_df = pd.DataFrame(nodes)

    # Generate edges connecting roles to their skills
    edge_x = []
    edge_y = []
    
    for r_node in nodes[:n_roles]:
        r_name = r_node["name"]
        role_jobs = df[df[role_col] == r_name]
        r_skills = Counter()
        for lst in role_jobs["skill_list"]:
            if isinstance(lst, list):
                r_skills.update(lst)
        
        for s_node in nodes[n_roles:]:
            s_name = s_node["name"]
            if r_skills[s_name] >= 5:  # Connection threshold
                edge_x.extend([r_node["x"], s_node["x"], None])
                edge_y.extend([r_node["y"], s_node["y"], None])

    fig = go.Figure()

    # Draw edge lines
    fig.add_trace(go.Scatter(
        x=edge_x, y=edge_y,
        mode="lines",
        line=dict(width=1, color="rgba(148, 163, 184, 0.25)"),
        hoverinfo="none"
    ))

    # Draw nodes
    fig.add_trace(go.Scatter(
        x=nodes_df["x"], y=nodes_df["y"],
        mode="markers+text",
        text=nodes_df["name"],
        textposition="top center",
        marker=dict(
            size=nodes_df["size"],
            color=nodes_df["color"],
            line=dict(width=2, color="#0f172a")
        ),
        textfont=dict(size=10, color="#f1f5f9"),
        hoverinfo="text",
        hovertext=[f"{row['type']}: {row['name']}" for _, row in nodes_df.iterrows()]
    ))

    fig.update_layout(
        title="Interactive Career & Skill Co-occurrence Map",
        showlegend=False,
        hovermode="closest",
        xaxis=dict(showgrid=False, zeroline=False, showticklabels=False),
        yaxis=dict(showgrid=False, zeroline=False, showticklabels=False),
        height=550
    )
    return apply_plotly_dark_theme(fig)
