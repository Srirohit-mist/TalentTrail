"""
TalentTrail – Page 4: Salary Prediction Engine
Machine Learning Regression Pipeline with Cross-Validation and Empirical Prediction Intervals.
Demonstrates FDS Modules 5 & 6.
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
from src.salary_prediction import SalaryPredictionPipeline, find_similar_salary_records
from src.explainability import explain_salary_prediction
from database.database import log_model_evaluation

inject_custom_css()
init_session_state()

render_page_header(
    title="Salary Prediction Engine",
    description="Multi-model machine learning regression suite with 5-fold cross-validation and 90% confidence prediction intervals.",
    fds_module="FDS Modules 5 & 6"
)

df = st.session_state.get("df_clean", pd.DataFrame())

if df.empty or "salary_avg_usd" not in df.columns or df["salary_avg_usd"].dropna().empty:
    st.warning("Insufficient salary records in dataset to train compensation models.")
    st.stop()

# --- MODEL TRAINING OR RETRIEVAL --- #
@st.cache_resource(show_spinner=True)
def get_trained_salary_pipeline(n_records: int):
    pipeline = SalaryPredictionPipeline(random_state=42)
    eval_results = pipeline.train_and_evaluate(df)
    return pipeline, eval_results

try:
    pipeline, train_summary = get_trained_salary_pipeline(len(df))
    # Log to SQLite
    log_model_evaluation(
        model_type="salary_regression",
        algorithm_name=train_summary["best_model"],
        dataset_name=st.session_state.get("dataset_stats", {}).get("source_name", "dataset"),
        hyperparams={"cv": 5, "test_split": 0.20},
        metrics=train_summary["evaluation_table"][train_summary["best_model"]]
    )
except Exception as e:
    st.error(f"Model training error: {e}")
    st.stop()

# --- MODEL COMPARISON DASHBOARD --- #
st.subheader("🔬 Benchmark Evaluation: Regression Algorithms")
st.caption("Comparing 5 supervised regression algorithms against a Dummy baseline on held-out test data (80/20 train/test split):")

eval_table = pd.DataFrame(train_summary["evaluation_table"]).T.reset_index()
eval_table.columns = ["Algorithm", "Test MAE ($)", "Test MSE", "Test RMSE ($)", "Test R²", "5-Fold CV MAE ($)", "CV MAE Std ($)", "CV R²"]

# Highlight best model
st.dataframe(
    eval_table[["Algorithm", "Test MAE ($)", "Test RMSE ($)", "Test R²", "5-Fold CV MAE ($)", "CV R²"]],
    use_container_width=True,
    hide_index=True
)

st.success(f"🏆 **Selected Production Model**: `{train_summary['best_model']}` (Lowest generalization RMSE of ${train_summary['evaluation_table'][train_summary['best_model']]['test_rmse']:,.0f})")

# Visual comparison chart
fig_eval = px.bar(
    eval_table,
    x="Algorithm",
    y="Test RMSE ($)",
    color="Test R²",
    color_continuous_scale="Tealgrn",
    text=eval_table["Test RMSE ($)"].apply(lambda x: f"${x:,.0f}"),
    title="Test Set Root Mean Squared Error (Lower is Better)"
)
st.plotly_chart(apply_plotly_dark_theme(fig_eval), use_container_width=True)

# --- INTERACTIVE SALARY ESTIMATOR --- #
st.markdown("---")
st.subheader("💡 Interactive Compensation Estimation")
st.caption("Select your profile parameters to compute estimated market compensation range:")

c1, c2, c3 = st.columns(3)
with c1:
    role_options = sorted(df["standard_role"].dropna().unique().tolist())
    sel_role = st.selectbox("Role Category", role_options, index=0)
    exp_input = st.number_input("Years of Professional Experience", min_value=0.0, max_value=25.0, value=3.5, step=0.5)

with c2:
    loc_options = sorted(df["location_clean"].dropna().unique().tolist())
    sel_loc = st.selectbox("Job Location", loc_options, index=0)
    ind_options = sorted(df["industry"].dropna().unique().tolist()) if "industry" in df.columns else ["Technology"]
    sel_ind = st.selectbox("Industry Vertical", ind_options, index=0)

with c3:
    emp_options = sorted(df["employment_type"].dropna().unique().tolist()) if "employment_type" in df.columns else ["Full-time"]
    sel_emp = st.selectbox("Employment Contract", emp_options, index=0)
    n_skills = st.slider("Number of Relevant Skills", 1, 15, 6)

if st.button("🔮 Calculate Salary Estimate & Uncertainty Range", use_container_width=True):
    pred_res = pipeline.predict_salary(
        standard_role=sel_role,
        experience_years=exp_input,
        location_clean=sel_loc,
        industry=sel_ind,
        employment_type=sel_emp,
        skill_count=n_skills
    )
    
    st.markdown("---")
    st.subheader("💵 Compensation Prediction Results")

    p1, p2, p3 = st.columns(3)
    with p1:
        render_metric_card("Point Estimate", f"${pred_res['predicted_salary_usd']:,.0f}", f"Model: {pred_res['model_used']}")
    with p2:
        render_metric_card("90% Lower Bound", f"${pred_res['lower_bound_usd']:,.0f}", "Empirical conservative estimate")
    with p3:
        render_metric_card("90% Upper Bound", f"${pred_res['upper_bound_usd']:,.0f}", "High-end market tier")

    # Explainability breakdown
    expl = explain_salary_prediction(pred_res, {
        "standard_role": sel_role,
        "experience_years": exp_input,
        "location_clean": sel_loc
    })
    
    with st.expander("🔍 Model Decision Drivers & Transparency", expanded=True):
        st.markdown(f"**Rationale:** {expl['summary']}")
        for d in expl["key_drivers"]:
            st.markdown(f"- 📌 {d}")
        st.info(f"🛡️ **Responsible AI Notice**: {expl['ethical_note']}")

    # Similar Historical Records
    st.markdown("#### 📂 Similar Observed Postings in Dataset")
    sim_df = find_similar_salary_records(df, sel_role, exp_input, top_n=4)
    if not sim_df.empty:
        st.dataframe(sim_df, use_container_width=True, hide_index=True)
    else:
        st.caption("No historical records matching this subset.")
