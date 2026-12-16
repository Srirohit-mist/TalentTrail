"""
TalentTrail – Page 5: Future Skill Demand Predictor
Historical Time-Series Trend Analysis & Chronologically Backtested Baseline Forecasting.
Demonstrates FDS Modules 3 & 6.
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
from src.demand_forecasting import (
    aggregate_skill_demand_by_month, forecast_skill_demand,
    get_skill_growth_leaderboard
)

inject_custom_css()
init_session_state()

render_page_header(
    title="Future Skill Demand Predictor",
    description="Analyze temporal adoption curves, growth momentum, and backtested baseline forecasts for technical skills.",
    fds_module="FDS Modules 3 & 6"
)

df = st.session_state.get("df_clean", pd.DataFrame())

if df.empty or "posted_year_month" not in df.columns or df["posted_year_month"].dropna().empty:
    st.warning("Insufficient chronological posting dates in dataset for temporal time-series forecasting.")
    st.stop()

# --- TOP MOMENTUM SKILLS LEADERBOARD --- #
st.subheader("🚀 High-Momentum Skill Growth Leaderboard")
st.caption("Quantifies momentum by comparing posting frequency between early and recent observation periods:")

leaderboard = get_skill_growth_leaderboard(df, min_occurrences=15)
if not leaderboard.empty:
    st.dataframe(
        leaderboard.head(10)[["skill", "early_period_count", "late_period_count", "total_count", "growth_rate_pct", "trend"]],
        use_container_width=True,
        hide_index=True
    )
else:
    st.info("Insufficient span of chronological dates for momentum leaderboard.")

# --- INDIVIDUAL SKILL FORECASTING ENGINE --- #
st.markdown("---")
st.subheader("📈 Skill Adoption Trajectory & Forward Forecast")

from collections import Counter
all_skills = Counter()
for lst in df["skill_list"]:
    if isinstance(lst, list):
        all_skills.update(lst)

common_skills = [s for s, _ in all_skills.most_common(40)]
selected_skill = st.selectbox("Select Technical Skill to Forecast", common_skills, index=0)

monthly_df = aggregate_skill_demand_by_month(df, selected_skill)

if monthly_df.empty or len(monthly_df) < 5:
    st.warning(f"⚠️ Insufficient historical observations for '{selected_skill}' ({len(monthly_df)} months found, minimum 5 required for defensible forecasting).")
    st.stop()

forecast_res = forecast_skill_demand(monthly_df, forecast_horizon=4)

if not forecast_res["is_sufficient"]:
    st.info(forecast_res["message"])
    st.stop()

# KPI Row
m1, m2, m3, m4 = st.columns(4)
with m1:
    render_metric_card("Historical Momentum", f"{forecast_res['momentum_pct']:+0.1f}%", f"Trend: {forecast_res['trend_direction']}")
with m2:
    render_metric_card("Monthly Slope", f"{forecast_res['slope_per_month']:+0.2f}", "Postings delta/mo")
with m3:
    render_metric_card("Backtest MAE", f"{forecast_res['backtest_mae']:.1f}", "Validation Error")
with m4:
    render_metric_card("Backtest RMSE", f"{forecast_res['backtest_rmse']:.1f}", "Model Evaluation")

# Combined Visualization: Historical Curve (Solid) vs Future Forecast (Dashed)
fig = go.Figure()

# Historical Trace
fig.add_trace(go.Scatter(
    x=monthly_df["period"],
    y=monthly_df["skill_jobs"],
    mode="lines+markers",
    name="Observed History",
    line=dict(color="#38bdf8", width=3),
    marker=dict(size=7)
))

# Forecast Trace
# Connect last historical point to first forecast point
last_x = monthly_df["period"].iloc[-1]
last_y = monthly_df["skill_jobs"].iloc[-1]

forecast_x = [last_x] + forecast_res["forecast_periods"]
forecast_y = [last_y] + forecast_res["forecast_values"]

fig.add_trace(go.Scatter(
    x=forecast_x,
    y=forecast_y,
    mode="lines+markers",
    name="Forward Forecast (Linear Baseline)",
    line=dict(color="#f472b6", width=3, dash="dash"),
    marker=dict(size=8, symbol="diamond")
))

fig.update_layout(
    title=f"Monthly Postings Demand Trajectory for '{selected_skill}'",
    xaxis_title="Timeline (Year-Month)",
    yaxis_title="Observed / Predicted Job Postings",
    height=450
)

st.plotly_chart(apply_plotly_dark_theme(fig), use_container_width=True)

# Methodology & Ethical Disclaimer
with st.expander("ℹ️ Forecasting Methodology & Defensible Limitations"):
    st.markdown(f"""
    - **Chronological Backtesting**: The model trained on historical months prior to the final validation window, achieving a Mean Absolute Error of **{forecast_res['backtest_mae']} postings**.
    - **Method**: Ordinary Least Squares (OLS) linear trend projection.
    - **Responsible Limitation**: {forecast_res['disclaimer']}
    """)
