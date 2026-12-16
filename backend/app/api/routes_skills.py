"""
Skill Intelligence & Forecasting API Routes
"""

from fastapi import APIRouter
from backend.app.services.dataset_service import dataset_service
from backend.app.services.analytics_service import get_skill_network_graph
from src.exploratory_analysis import get_skill_frequencies
from src.skill_combinations import build_cooccurrence_matrix, compute_association_rules
from src.demand_forecasting import (
    get_skill_growth_leaderboard, aggregate_skill_demand_by_month, forecast_skill_demand
)
from backend.app.schemas.api_schemas import SkillGapRequest
from backend.app.services.recommendation_service import skill_gap_service

router = APIRouter(prefix="/skills", tags=["Skills"])


@router.get("/trending")
def trending_skills():
    df = dataset_service.get_df()
    top_df = get_skill_frequencies(df, top_n=20)
    leaderboard = get_skill_growth_leaderboard(df, min_occurrences=15)

    most_demanded = [
        {"skill": str(r["skill"]), "count": int(r["count"]), "percentage": float(r["percentage"])}
        for _, r in top_df.iterrows()
    ] if not top_df.empty else []

    growth_data = [
        {
            "skill": str(r["skill"]),
            "early_period_count": int(r["early_period_count"]),
            "late_period_count": int(r["late_period_count"]),
            "total_count": int(r["total_count"]),
            "growth_rate_pct": float(r["growth_rate_pct"]),
            "trend": str(r["trend"])
        }
        for _, r in leaderboard.head(15).iterrows()
    ] if not leaderboard.empty else []
    
    return {
        "most_demanded": most_demanded,
        "growth_leaderboard": growth_data
    }


@router.get("/cooccurrence")
def skill_cooccurrence(top_n: int = 15):
    df = dataset_service.get_df()
    matrix_df, top_skills = build_cooccurrence_matrix(df, top_n_skills=top_n)
    rules_df = compute_association_rules(df, min_support=0.04, min_confidence=0.25, top_n=15)

    matrix_data = []
    if not matrix_df.empty:
        for r_name in matrix_df.index:
            matrix_data.append({
                "skill": r_name,
                "values": matrix_df.loc[r_name].to_dict()
            })

    rules_list = rules_df.to_dict("records") if not rules_df.empty else []
    return {
        "top_skills": top_skills,
        "cooccurrence_matrix": matrix_data,
        "association_rules": rules_list,
        "rules": rules_list
    }


@router.get("/network")
def skill_network():
    return get_skill_network_graph()


@router.post("/gap")
@router.post("/gap-analysis")
def gap_analysis(payload: SkillGapRequest):
    res = skill_gap_service(payload.target_role, payload.user_skills)
    res["fit_score"] = round(res.get("core_coverage_pct", 75.0))
    res["missing_skills"] = res.get("missing_core_skills", []) + res.get("missing_elective_skills", [])
    return res


@router.get("/forecast")
def forecast_skill(skill: str = "Python"):
    df = dataset_service.get_df()
    monthly = aggregate_skill_demand_by_month(df, skill)
    if monthly.empty:
        return {"is_sufficient": False, "message": f"Skill '{skill}' has no historical observations."}
    
    fc = forecast_skill_demand(monthly, forecast_horizon=4)
    return {
        "skill": skill,
        "historical": monthly.to_dict("records"),
        "forecast": fc
    }
