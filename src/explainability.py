"""
TalentTrail Explainability & Transparency Module
Provides human-readable rationales, feature attribution insights, and ethical caveats.
Demonstrates FDS Module 10 (Explainability, Ethics & Accountability).
"""

from typing import Dict, Any, List


def explain_salary_prediction(prediction_result: Dict[str, Any], features: Dict[str, Any]) -> Dict[str, Any]:
    """Explains factors driving salary regression outputs."""
    role = features.get("standard_role", "Technical Role")
    exp = features.get("experience_years", 0.0)
    loc = features.get("location_clean", "Unspecified")
    pred = prediction_result.get("predicted_salary_usd", 0.0)
    lower = prediction_result.get("lower_bound_usd", 0.0)
    upper = prediction_result.get("upper_bound_usd", 0.0)

    drivers = []
    if exp > 5.0:
        drivers.append(f"Seniority tier (+{exp} years experience) significantly elevates baseline pay.")
    elif exp < 2.0:
        drivers.append(f"Early-career profile ({exp} years experience) benchmarked at foundational pay rates.")

    if any(tier_loc in loc.lower() for tier_loc in ["san francisco", "new york", "seattle"]):
        drivers.append(f"High-cost metro location ({loc}) incorporates regional market adjustments.")

    drivers.append(f"Role title '{role}' establishes the primary market compensation band.")

    return {
        "summary": f"Estimated base compensation is ${pred:,.0f} with a 90% confidence range of ${lower:,.0f} to ${upper:,.0f}.",
        "key_drivers": drivers,
        "uncertainty_rationale": "Uncertainty band accounts for variance in company funding stage, bonus equity structures, and individual interview performance.",
        "ethical_note": "Predictions reflect observed historical market distributions and must not be used to constrain salary negotiations or discriminate against candidates."
    }


def explain_recommendation_fit(job_title: str, matching_skills: List[str], missing_skills: List[str],
                               coverage_pct: float, experience_fit: float) -> str:
    """Provides plain-language rationale for why a job was recommended."""
    matched_text = ", ".join(matching_skills[:4]) if matching_skills else "none directly listed"
    missing_text = ", ".join(missing_skills[:3]) if missing_skills else "none - complete coverage"

    return (
        f"Recommended '{job_title}' due to {coverage_pct}% skill alignment. "
        f"You already possess {len(matching_skills)} required competencies ({matched_text}). "
        f"Acquiring {missing_text} would eliminate remaining qualifications gaps."
    )
