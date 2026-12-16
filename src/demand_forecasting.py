"""
TalentTrail Future Skill Demand Predictor & Trend Forecaster
Analyzes temporal skill frequencies across monthly postings, calculates momentum,
and generates linear trend & moving-average forecasts with chronological backtesting evaluation.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple, Optional
from datetime import datetime


def aggregate_skill_demand_by_month(df: pd.DataFrame, target_skill: str) -> pd.DataFrame:
    """
    Computes monthly posting counts and frequency percentages for a given skill.
    """
    if "posted_year_month" not in df.columns or "skill_list" not in df.columns or df.empty:
        return pd.DataFrame()

    valid = df.dropna(subset=["posted_year_month"]).copy()
    if valid.empty:
        return pd.DataFrame()

    # Identify whether target_skill is in skill_list
    target_lower = target_skill.lower().strip()
    valid["has_skill"] = valid["skill_list"].apply(
        lambda lst: any(s.lower() == target_lower for s in lst) if isinstance(lst, list) else False
    )

    monthly_total = valid.groupby("posted_year_month").size().rename("total_jobs")
    monthly_skill = valid[valid["has_skill"]].groupby("posted_year_month").size().rename("skill_jobs")

    merged = pd.concat([monthly_total, monthly_skill], axis=1).fillna(0).reset_index()
    merged.columns = ["period", "total_jobs", "skill_jobs"]
    merged["skill_jobs"] = merged["skill_jobs"].astype(int)
    merged["adoption_pct"] = (merged["skill_jobs"] / merged["total_jobs"] * 100).round(2)
    merged = merged.sort_values(by="period").reset_index(drop=True)

    return merged


def forecast_skill_demand(monthly_df: pd.DataFrame, forecast_horizon: int = 4) -> Dict[str, Any]:
    """
    Generates forward-looking baseline forecasts using chronologically ordered data.
    Computes train/test backtesting evaluation metrics (MAE, RMSE).
    """
    if len(monthly_df) < 5:
        return {
            "is_sufficient": False,
            "message": f"Insufficient historical observations ({len(monthly_df)} periods available, minimum 5 required for defensible forecasting)."
        }

    # Time indices t = 0, 1, 2, ...
    y = monthly_df["skill_jobs"].values.astype(float)
    x = np.arange(len(y))

    # Chronological backtest: use first N-2 for training, test on last 2 periods
    n_test = min(2, len(y) - 3)
    train_x, test_x = x[:-n_test], x[-n_test:]
    train_y, test_y = y[:-n_test], y[-n_test:]

    # Fit linear trend on train
    slope, intercept = np.polyfit(train_x, train_y, 1)
    test_pred = slope * test_x + intercept
    test_mae = float(np.mean(np.abs(test_y - test_pred)))
    test_rmse = float(np.sqrt(np.mean((test_y - test_pred) ** 2)))

    # Fit full model for forward forecasting
    full_slope, full_intercept = np.polyfit(x, y, 1)

    future_x = np.arange(len(y), len(y) + forecast_horizon)
    future_preds = np.maximum(0, full_slope * future_x + full_intercept).round(1)

    # Generate future period labels (YYYY-MM)
    last_period_str = str(monthly_df["period"].iloc[-1])
    try:
        last_dt = datetime.strptime(last_period_str, "%Y-%m")
    except ValueError:
        last_dt = datetime(2026, 1, 1)

    future_periods = []
    for step in range(1, forecast_horizon + 1):
        m = (last_dt.month + step - 1) % 12 + 1
        y_offset = (last_dt.month + step - 1) // 12
        new_year = last_dt.year + y_offset
        future_periods.append(f"{new_year:04d}-{m:02d}")

    # Calculate momentum (% change between first half and second half)
    half = len(y) // 2
    past_avg = np.mean(y[:half])
    recent_avg = np.mean(y[half:])
    momentum_pct = round(((recent_avg - past_avg) / past_avg * 100), 1) if past_avg > 0 else 0.0

    forecast_records = [
        {"period": p, "predicted_postings": p_val, "is_forecast": True}
        for p, p_val in zip(future_periods, future_preds)
    ]

    return {
        "is_sufficient": True,
        "momentum_pct": momentum_pct,
        "trend_direction": "Growing" if full_slope > 0.05 else ("Declining" if full_slope < -0.05 else "Stable"),
        "slope_per_month": round(float(full_slope), 2),
        "backtest_mae": round(test_mae, 2),
        "backtest_rmse": round(test_rmse, 2),
        "forecast_periods": future_periods,
        "forecast_values": list(future_preds),
        "forecast_df": pd.DataFrame(forecast_records),
        "disclaimer": (
            "Forecasts are baseline linear statistical extrapolations of historical observations. "
            "Macroeconomic disruptions, tech hype cycles, and policy shifts may cause actual outcomes to diverge significantly."
        )
    }


def get_skill_growth_leaderboard(df: pd.DataFrame, min_occurrences: int = 25) -> pd.DataFrame:
    """
    Ranks tracked skills by recent growth momentum (% change over chronological split).
    """
    if "posted_year_month" not in df.columns or "skill_list" not in df.columns or df.empty:
        return pd.DataFrame()

    periods = sorted(df["posted_year_month"].dropna().unique())
    if len(periods) < 4:
        return pd.DataFrame()

    mid_idx = len(periods) // 2
    early_periods = set(periods[:mid_idx])
    late_periods = set(periods[mid_idx:])

    early_df = df[df["posted_year_month"].isin(early_periods)]
    late_df = df[df["posted_year_month"].isin(late_periods)]

    from collections import Counter
    early_counts = Counter()
    for lst in early_df["skill_list"]:
        if isinstance(lst, list):
            early_counts.update(lst)

    late_counts = Counter()
    for lst in late_df["skill_list"]:
        if isinstance(lst, list):
            late_counts.update(lst)

    rows = []
    all_skills = set(early_counts.keys()).union(set(late_counts.keys()))
    for s in all_skills:
        c1 = early_counts.get(s, 0)
        c2 = late_counts.get(s, 0)
        if (c1 + c2) >= min_occurrences:
            growth = round(((c2 - c1) / max(1, c1)) * 100, 1)
            rows.append({
                "skill": s,
                "early_period_count": c1,
                "late_period_count": c2,
                "total_count": c1 + c2,
                "growth_rate_pct": growth,
                "trend": "Surging" if growth >= 20 else ("Declining" if growth <= -15 else "Stable")
            })

    leaderboard = pd.DataFrame(rows).sort_values(by="growth_rate_pct", ascending=False).reset_index(drop=True)
    return leaderboard
