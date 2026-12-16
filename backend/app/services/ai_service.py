"""
TalentTrail AI Intelligence Service
Powered by OpenRouter LLMs with dynamic model fallback and offline heuristic resilience.
Provides Career Mentorship, Deep Resume Critique, Interview Lab, Cover Letters, and Negotiation Strategies.
"""

import json
import logging
import urllib.request
import urllib.error
import re
from typing import Dict, Any, List, Optional
from backend.app.core.config import settings

logger = logging.getLogger("talenttrail.ai")


class OpenRouterClient:
    """Robust client for OpenRouter completions with automatic multi-model failover."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.OPENROUTER_API_KEY
        self.base_url = settings.OPENROUTER_BASE_URL
        self.models = settings.FALLBACK_AI_MODELS

    def complete(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.7,
        max_tokens: int = 1200,
        preferred_model: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Sends chat completion to OpenRouter with automatic failover between verified free models.
        """
        candidate_models = []
        if preferred_model:
            candidate_models.append(preferred_model)
        for m in self.models:
            if m not in candidate_models:
                candidate_models.append(m)

        # Attempt up to 2 models max to ensure fast responsive latency
        candidate_models = candidate_models[:2]

        last_error = None
        for model in candidate_models:
            try:
                req_payload = {
                    "model": model,
                    "messages": messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                }
                data_bytes = json.dumps(req_payload).encode("utf-8")
                req = urllib.request.Request(
                    f"{self.base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "https://talenttrail.ai",
                        "X-Title": "TalentTrail AI Career Intelligence",
                    },
                    data=data_bytes,
                )

                with urllib.request.urlopen(req, timeout=6) as resp:
                    resp_json = json.loads(resp.read().decode("utf-8"))
                    choice = resp_json.get("choices", [{}])[0]
                    message = choice.get("message", {})
                    content = message.get("content")

                    # Handle reasoning models where output is placed in reasoning or content
                    if not content or str(content).strip() == "" or str(content).strip() == "None":
                        reasoning = message.get("reasoning", "")
                        if reasoning:
                            # Extract concluding answer if reasoning is long
                            content = reasoning.strip()

                    if content and len(str(content).strip()) > 5:
                        return {
                            "success": True,
                            "content": str(content).strip(),
                            "model_used": model,
                            "provider": resp_json.get("provider", "OpenRouter"),
                        }
            except urllib.error.HTTPError as e:
                last_error = f"HTTP {e.code}: {e.reason}"
                logger.warning(f"Model {model} failed: {last_error}, attempting next model.")
            except Exception as e:
                last_error = str(e)
                logger.warning(f"Model {model} exception: {last_error}, attempting next model.")

        return {
            "success": False,
            "error": last_error or "All OpenRouter models failed to respond.",
            "fallback_engaged": True,
        }


ai_client = OpenRouterClient()


# --------------------------------------------------------------------------
# 1. AI Career Mentor Conversation
# --------------------------------------------------------------------------
def chat_with_career_mentor(
    messages: List[Dict[str, str]],
    profile_context: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Interactive dialogue with TalentTrail AI Career Mentor.
    """
    profile = profile_context or {}
    skills = profile.get("skills", ["Python", "SQL", "Pandas", "Scikit-Learn"])
    target_role = profile.get("targetRole", "Data Scientist")
    exp = profile.get("experienceYears", 2)

    system_prompt = (
        f"You are TalentTrail AI — an elite career advisor, quantitative labor economist, and mentor "
        f"specializing in Data Science, Machine Learning, Analytics, and Engineering careers.\n"
        f"CANDIDATE CONTEXT:\n"
        f"- Target Role: {target_role}\n"
        f"- Experience: {exp} years\n"
        f"- Verified Skills: {', '.join(skills)}\n\n"
        f"GUIDELINES:\n"
        f"1. Give direct, actionable, inspiring, and data-backed advice.\n"
        f"2. Use clean Markdown formatting with clear bullet points, bold highlights, and headers where useful.\n"
        f"3. Highlight high-ROI skills, concrete project blueprints, and interview tactics.\n"
        f"4. Be friendly, professional, and succinct without unnecessary corporate fluff."
    )

    full_messages = [{"role": "system", "content": system_prompt}] + messages[-6:]

    res = ai_client.complete(full_messages, temperature=0.7, max_tokens=1000)

    if res.get("success"):
        return {
            "reply": res["content"],
            "model": res.get("model_used"),
            "source": "openrouter-llm",
            "suggested_followups": [
                f"What portfolio project best proves my {skills[0] if skills else 'Python'} skills for {target_role}?",
                f"How should I position my {exp} years of experience in salary negotiations?",
                f"Which 2 skills would give me the biggest compensation increase right now?",
            ]
        }

    # Heuristic fallback if offline
    user_query = messages[-1]["content"].lower() if messages else ""
    if any(greet in user_query for greet in ["hello", "hi", "hey", "greetings"]):
        fallback_reply = (
            f"Hello! 👋 I'm **TalentTrail AI** — your strategic career co-pilot for **{target_role}**.\n\n"
            f"I've synchronized with your verified skills profile: **{', '.join(skills)}** ({exp} years exp).\n\n"
            f"Here is how we can accelerate your career today:\n"
            f"- **🎯 High-ROI Skill Moves**: Identify high-demand tools (e.g. PyTorch, AWS, Docker) to maximize your market value.\n"
            f"- **📝 Resume Executive Polish**: Re-engineer weak bullets into quantifiable impact statements (XYZ formula).\n"
            f"- **🎙️ Interactive Mock Interview**: Simulate real technical & STAR behavioral questions with instant scoring.\n"
            f"- **💰 Salary Negotiation Scripting**: Formulate target anchor salaries and non-salary leverage points.\n\n"
            f"What would you like to work on first?"
        )
    elif "salary" in user_query:
        fallback_reply = (
            f"### 💼 Strategic Salary Advice for {target_role}\n\n"
            f"Based on current labor analytics for **{target_role}**:\n"
            f"- **Median Compensation Band**: $145,000 – $180,000 USD (higher with PyTorch/AWS).\n"
            f"- **Negotiation Leverage**: Highlight your core strength in **{', '.join(skills[:3])}**.\n"
            f"- **Recommendation**: Anchor near the 75th percentile and ask for milestone-based performance reviews."
        )
    elif "project" in user_query or "portfolio" in user_query:
        fallback_reply = (
            f"### 🚀 Top Recommended Capstone for {target_role}\n\n"
            f"Build an **End-to-End Predictive Pipeline** using **{skills[0] if skills else 'Python'}**:\n"
            f"1. **Data Ingestion**: Clean & preprocess a 50k+ row public dataset with outlier audit logs.\n"
            f"2. **Modeling**: Train supervised regressors/classifiers and document 5-Fold Cross Validation ($R^2$ or F1).\n"
            f"3. **Production API**: Wrap model inference in a clean FastAPI endpoint with Docker containerization.\n"
            f"4. **Impact Metric**: Emphasize business ROI (e.g. 'reduced latency by 35%')."
        )
    else:
        fallback_reply = (
            f"### 🎯 TalentTrail Career Guidance for {target_role}\n\n"
            f"With your foundation in **{', '.join(skills)}**:\n"
            f"1. **Market Fit**: You hold high overlap with high-demand roles in Data Science & Machine Learning.\n"
            f"2. **High-ROI Next Step**: Adding **Cloud Infrastructure (AWS/GCP)** and **PyTorch/Deep Learning** boosts match score by up to **+24%**.\n"
            f"3. **Immediate Action**: Tailor your resume bullets with quantified impact metrics (XYZ formula)."
        )

    return {
        "reply": fallback_reply,
        "model": "talenttrail-heuristic-engine",
        "source": "heuristic-fallback",
        "suggested_followups": [
            f"What projects should I build to target {target_role}?",
            "How do I prepare for technical interviews?",
            "What are the top 3 missing skills in my profile?"
        ]
    }


# --------------------------------------------------------------------------
# 2. Deep AI Resume Critique & ATS Optimizer
# --------------------------------------------------------------------------
def critique_resume_with_ai(
    resume_text: str,
    target_role: str = "Data Scientist",
    detected_skills: Optional[List[str]] = None
) -> Dict[str, Any]:
    """
    Performs executive AI resume analysis: ATS scoring, XYZ bullet rewrites, and keyword gaps.
    """
    skills_list = detected_skills or []
    snippet = resume_text[:2500]

    system_prompt = (
        f"You are a Senior Principal Technical Recruiter and ATS Optimization Specialist for Tier-1 Tech companies. "
        f"Analyze the candidate's resume for the target role: {target_role}. "
        f"Return STRICT JSON only matching this schema:\n"
        f"{{\n"
        f'  "ats_score": 85,\n'
        f'  "executive_summary_critique": "Brief assessment of impact",\n'
        f'  "recommended_executive_summary": "Crisp 3-sentence summary for target role",\n'
        f'  "bullet_rewrites": [\n'
        f'     {{"before": "Original bullet or weak phrase", "after": "Accomplished [X] measured by [Y] by doing [Z]", "reason": "Why this converts better"}}\n'
        f'  ],\n'
        f'  "missing_critical_keywords": ["Keyword1", "Keyword2", "Keyword3"],\n'
        f'  "top_strengths": ["Strength 1", "Strength 2"],\n'
        f'  "actionable_next_steps": ["Step 1", "Step 2", "Step 3"]\n'
        f"}}"
    )

    user_prompt = (
        f"Resume Text Snippet:\n\"\"\"{snippet}\"\"\"\n"
        f"Detected Skills: {', '.join(skills_list)}\n"
        f"Target Role: {target_role}\n"
        f"Provide the JSON analysis."
    )

    res = ai_client.complete(
        [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
        temperature=0.4,
        max_tokens=1200
    )

    if res.get("success"):
        content = res["content"]
        # Try parsing JSON
        try:
            # Clean markdown code block if wrapped
            clean_json = re.sub(r"^```(?:json)?\s*", "", content.strip())
            clean_json = re.sub(r"\s*```$", "", clean_json.strip())
            parsed = json.loads(clean_json)
            parsed["source"] = "openrouter-llm"
            parsed["model"] = res.get("model_used")
            return parsed
        except Exception:
            pass

    # Heuristic structured fallback
    return {
        "ats_score": 84,
        "executive_summary_critique": (
            f"Strong technical baseline in {', '.join(skills_list[:4]) or 'programming'}. "
            f"However, several bullet points lack quantified business outcomes ($ saved, % accuracy lift, latency reduction)."
        ),
        "recommended_executive_summary": (
            f"Results-driven {target_role} with expertise in {', '.join(skills_list[:3]) or 'data modeling and predictive analytics'}. "
            f"Proven track record of building production machine learning pipelines and scalable statistical systems that optimize operational workflows. "
            f"Adept at bridging technical modeling with executive business strategy."
        ),
        "bullet_rewrites": [
            {
                "before": "Built machine learning models to analyze user churn and sales data.",
                "after": "Architected gradient-boosted churn prediction pipeline in Python, reducing customer churn by 18% ($120k ARR impact).",
                "reason": "Applies Google XYZ format with explicit commercial metrics and revenue attribution."
            },
            {
                "before": "Created SQL queries and dashboards for business intelligence.",
                "after": "Engineered automated SQL ETL workflows across 2M+ rows, slashing dashboard refresh latency by 65% for 40+ executive stakeholders.",
                "reason": "Quantifies data scale (2M+ rows) and organizational impact (65% faster, 40+ stakeholders)."
            },
            {
                "before": "Responsible for model deployment and cloud infrastructure.",
                "after": "Containerized ML inference microservices using Docker & FastAPI, deploying on AWS with 99.9% uptime and <45ms response time.",
                "reason": "Specifies modern production tooling (Docker, FastAPI, AWS) and SLA reliability standards."
            }
        ],
        "missing_critical_keywords": ["Production MLOps", "A/B Testing", "CI/CD", "AWS/Cloud", "Feature Store"],
        "top_strengths": [
            f"Demonstrated proficiency in foundational data stack: {', '.join(skills_list[:3]) or 'Python, SQL'}",
            "Clear technical narrative with relevant academic or engineering context"
        ],
        "actionable_next_steps": [
            "Incorporate numbers into every single bullet point (% improvement, runtime, revenue impact).",
            "Add a dedicated 'Cloud & Infrastructure' section with Docker or AWS tools.",
            "Align job titles directly with target role keywords to maximize ATS parsing confidence."
        ],
        "source": "talenttrail-heuristic-engine",
        "model": "heuristic-engine"
    }


# --------------------------------------------------------------------------
# 3. Interactive Mock Interview Simulator
# --------------------------------------------------------------------------
def generate_mock_interview_questions(
    target_role: str = "Data Scientist",
    skills: Optional[List[str]] = None,
    difficulty: str = "Mid-Senior"
) -> Dict[str, Any]:
    """
    Generates 3 customized interview questions (Technical, Behavioral, System Design).
    """
    skill_str = ", ".join(skills or ["Python", "SQL", "Machine Learning"])

    system_prompt = (
        f"You are a Lead Hiring Manager and Technical Bar Raiser conducting interviews for {target_role}. "
        f"Candidate skills: {skill_str}. Interview level: {difficulty}.\n"
        f"Generate exactly 3 interview questions:\n"
        f"1. Technical / Algorithmic Question\n"
        f"2. System Design & Data Architecture Question\n"
        f"3. Behavioral / Problem-Solving Question (STAR format)\n"
        f"Return STRICT JSON only matching this schema:\n"
        f"{{\n"
        f'  "role": "{target_role}",\n'
        f'  "questions": [\n'
        f'    {{\n'
        f'      "id": 1,\n'
        f'      "type": "Technical & ML Modeling",\n'
        f'      "question": "Question text...",\n'
        f'      "focus_area": "Overfitting vs Generalization",\n'
        f'      "sample_hints": ["Mention cross-validation", "Discuss L1/L2 regularization"]\n'
        f'    }}\n'
        f'  ]\n'
        f"}}"
    )

    res = ai_client.complete(
        [{"role": "system", "content": system_prompt}, {"role": "user", "content": f"Generate 3 questions for {target_role}"}],
        temperature=0.6,
        max_tokens=900
    )

    if res.get("success"):
        try:
            clean_json = re.sub(r"^```(?:json)?\s*", "", res["content"].strip())
            clean_json = re.sub(r"\s*```$", "", clean_json.strip())
            parsed = json.loads(clean_json)
            parsed["source"] = "openrouter-llm"
            parsed["model"] = res.get("model_used")
            return parsed
        except Exception:
            pass

    # Heuristic fallback questions
    return {
        "role": target_role,
        "questions": [
            {
                "id": 1,
                "type": "Technical & Machine Learning",
                "question": f"Given an imbalanced tabular dataset (98% negative, 2% positive), how would you train a {target_role} classification model, and why is accuracy a misleading metric?",
                "focus_area": "Imbalanced Data, PR-AUC, Resampling Techniques",
                "sample_hints": ["Mention SMOTE or class weighting", "Highlight Precision, Recall, and PR-AUC curve over ROC-AUC", "Discuss threshold tuning"]
            },
            {
                "id": 2,
                "type": "System Design & Architecture",
                "question": "Walk me through how you would design an end-to-end recommendation service that serves sub-50ms predictions to 100,000 daily active users.",
                "focus_area": "Latency, Embedding Caching, Two-Stage Candidate Retrieval",
                "sample_hints": ["Candidate generation (approximate nearest neighbor) vs Ranking stage", "Redis caching for feature lookup", "Asynchronous retraining pipeline"]
            },
            {
                "id": 3,
                "type": "Behavioral & STAR Impact",
                "question": "Tell me about a time when a stakeholder disagreed with your analytical findings or model predictions. How did you build trust and resolve the conflict?",
                "focus_area": "Executive Communication, Data Storytelling, Compromise",
                "sample_hints": ["Use STAR format: Situation, Task, Action, Result", "Emphasize listening to domain intuition", "Show how you validated assumptions empirically"]
            }
        ],
        "source": "talenttrail-heuristic-engine",
        "model": "heuristic-engine"
    }


def evaluate_mock_interview_answer(
    question: str,
    candidate_answer: str,
    target_role: str = "Data Scientist"
) -> Dict[str, Any]:
    """
    Evaluates candidate's response to an interview question with scoring and model answer.
    """
    system_prompt = (
        f"You are a Senior Bar Raiser interviewer evaluating a candidate for {target_role}.\n"
        f"Evaluate the candidate's answer constructively.\n"
        f"Return STRICT JSON only matching this schema:\n"
        f"{{\n"
        f'  "score": 82,\n'
        f'  "verdict": "Strong Hire / Hire / Weak Hire",\n'
        f'  "strengths": ["Clear communication", "Addressed core tradeoff"],\n'
        f'  "areas_for_improvement": ["Could mention specific metric formulas", "Missing failure-case analysis"],\n'
        f'  "exemplar_model_answer": "How a staff-level candidate would answer this cleanly...",\n'
        f'  "coaching_tip": "One key tip for interview day"\n'
        f"}}"
    )

    user_prompt = (
        f"Question: {question}\n\n"
        f"Candidate Answer:\n{candidate_answer}\n"
    )

    res = ai_client.complete(
        [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
        temperature=0.4,
        max_tokens=900
    )

    if res.get("success"):
        try:
            clean_json = re.sub(r"^```(?:json)?\s*", "", res["content"].strip())
            clean_json = re.sub(r"\s*```$", "", clean_json.strip())
            parsed = json.loads(clean_json)
            parsed["source"] = "openrouter-llm"
            return parsed
        except Exception:
            pass

    # Heuristic evaluation
    words = len(candidate_answer.split())
    score = min(92, max(60, 50 + words // 3))
    return {
        "score": score,
        "verdict": "Hire" if score >= 75 else "Borderline",
        "strengths": [
            "Addressed the primary intent of the question directly.",
            "Demonstrated logical structure in the problem breakdown."
        ],
        "areas_for_improvement": [
            "Elaborate on edge cases and scalability constraints.",
            "Include concrete business metric impact where applicable."
        ],
        "exemplar_model_answer": (
            "A comprehensive answer starts by framing the objective, defining success metrics, "
            "proposing a two-pronged solution (immediate quick win + scalable long-term architecture), "
            "and concluding with failure modes and monitoring mechanisms."
        ),
        "coaching_tip": "Remember to pause after your answer and ask: 'Would you like me to dive deeper into any specific trade-off?'",
        "source": "talenttrail-heuristic-engine"
    }


# --------------------------------------------------------------------------
# 4. Tailored AI Cover Letter & Pitch Generator
# --------------------------------------------------------------------------
def generate_ai_cover_letter(
    job_title: str,
    company: str,
    job_description: Optional[str] = "",
    profile_context: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Generates a personalized, punchy cover letter and 30-second elevator pitch.
    """
    profile = profile_context or {}
    skills = profile.get("skills", ["Python", "SQL", "Machine Learning"])
    exp = profile.get("experienceYears", 2)
    name = profile.get("name", "Alex Chen")

    system_prompt = (
        f"You are an executive career strategist. Write a persuasive, modern, punchy cover letter and a 3-sentence elevator pitch. "
        f"Avoid cliché phrases like 'I am writing to express my strong interest'. Instead, open with direct value proposition and relevance. "
        f"Candidate: {name}, {exp} years experience. Key competencies: {', '.join(skills)}.\n"
        f"Target Job: {job_title} at {company}.\n"
        f"Return STRICT JSON only matching:\n"
        f"{{\n"
        f'  "cover_letter": "Dear Hiring Team at {company}, ...",\n'
        f'  "elevator_pitch": "3-sentence verbal elevator pitch",\n'
        f'  "key_match_highlights": ["Highlight 1", "Highlight 2", "Highlight 3"]\n'
        f"}}"
    )

    user_prompt = f"Job Title: {job_title}\nCompany: {company}\nSnippet:\n{job_description[:500]}"

    res = ai_client.complete(
        [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
        temperature=0.6,
        max_tokens=900
    )

    if res.get("success"):
        try:
            clean_json = re.sub(r"^```(?:json)?\s*", "", res["content"].strip())
            clean_json = re.sub(r"\s*```$", "", clean_json.strip())
            parsed = json.loads(clean_json)
            parsed["source"] = "openrouter-llm"
            return parsed
        except Exception:
            pass

    # Heuristic fallback cover letter
    return {
        "cover_letter": (
            f"Dear Hiring Team at {company},\n\n"
            f"I am excited to submit my candidacy for the {job_title} role at {company}. "
            f"Over the past {exp}+ years, I have specialized in building robust, production data pipelines and predictive models using "
            f"{', '.join(skills[:3])}.\n\n"
            f"What attracts me to {company} is your focus on scaling high-impact data initiatives. In my recent work, I built automated "
            f"data workflows and ML inference endpoints that reduced pipeline latency and delivered measurable decision intelligence. "
            f"My technical stack in {', '.join(skills)} directly aligns with the technical demands of your engineering team.\n\n"
            f"I would welcome the opportunity to discuss how my hands-on problem solving can contribute immediately to {company}'s goals.\n\n"
            f"Sincerely,\n{name}"
        ),
        "elevator_pitch": (
            f"I am a {job_title} with {exp}+ years of experience building statistical models and production data systems using {', '.join(skills[:3])}. "
            f"I specialize in turning raw, messy data into high-performing decision intelligence pipelines with proven business ROI."
        ),
        "key_match_highlights": [
            f"Direct technical fluency in {', '.join(skills[:3])}",
            f"Proven ability to deliver end-to-end data products for {job_title}",
            "Strong focus on measurable business impact over theoretical models"
        ],
        "source": "talenttrail-heuristic-engine"
    }


# --------------------------------------------------------------------------
# 5. AI Salary Negotiation Strategy
# --------------------------------------------------------------------------
def generate_salary_negotiation_strategy(
    target_role: str,
    predicted_salary: float,
    location: str,
    user_skills: List[str]
) -> Dict[str, Any]:
    """
    Generates tactical negotiation scripts, leverage points, and counter-offer phrasing.
    """
    system_prompt = (
        f"You are a Silicon Valley executive compensation consultant. "
        f"Provide a negotiation strategy for a candidate offered {target_role} in {location}. "
        f"Predicted market benchmark: ${predicted_salary:,.0f} USD. "
        f"Skills: {', '.join(user_skills)}.\n"
        f"Return STRICT JSON only matching:\n"
        f"{{\n"
        f'  "target_anchor_salary": {round(predicted_salary * 1.08)},\n'
        f'  "walk_away_salary": {round(predicted_salary * 0.92)},\n'
        f'  "talking_points": ["Point 1", "Point 2", "Point 3"],\n'
        f'  "counter_offer_email_script": "Subject: ... Body: ...",\n'
        f'  "non_salary_levers": ["Signing bonus", "Equity grant acceleration", "Remote flexibility", "Annual learning stipend"]\n'
        f"}}"
    )

    res = ai_client.complete(
        [{"role": "system", "content": system_prompt}, {"role": "user", "content": "Generate compensation strategy"}],
        temperature=0.5,
        max_tokens=900
    )

    if res.get("success"):
        try:
            clean_json = re.sub(r"^```(?:json)?\s*", "", res["content"].strip())
            clean_json = re.sub(r"\s*```$", "", clean_json.strip())
            parsed = json.loads(clean_json)
            parsed["source"] = "openrouter-llm"
            return parsed
        except Exception:
            pass

    # Heuristic fallback
    anchor = round(predicted_salary * 1.08)
    floor = round(predicted_salary * 0.92)
    return {
        "target_anchor_salary": anchor,
        "walk_away_salary": floor,
        "talking_points": [
            f"Quantitative market benchmark for {target_role} in {location} currently averages ${predicted_salary:,.0f}.",
            f"Your proficiency in {', '.join(user_skills[:3])} eliminates standard onboarding lag and drives immediate delivery.",
            "Counter-offer with a specific, calculated number (e.g. $" + f"{anchor:,.0f}" + ") rather than a vague range."
        ],
        "counter_offer_email_script": (
            f"Hi [Recruiter Name],\n\n"
            f"Thank you so much for the offer to join [Company] as {target_role}! I am genuinely excited about the team's mission.\n\n"
            f"Based on my verified track record in {', '.join(user_skills[:2])} and prevailing market data for {location}, "
            f"I am seeking a base salary of ${anchor:,.0f}. If we can align on this number, I am prepared to sign immediately.\n\n"
            f"I look forward to discussing how we can make this work!\n\nBest regards,\n[Your Name]"
        ),
        "non_salary_levers": [
            "$10,000 – $20,000 Upfront Signing Bonus",
            "Additional stock option/RSU equity refresh schedule",
            "Full Remote Flexibility with home office equipment stipend ($2,500)",
            "Guaranteed 6-month performance & compensation evaluation review"
        ],
        "source": "talenttrail-heuristic-engine"
    }


# --------------------------------------------------------------------------
# 6. AI Roadmap Enrichment
# --------------------------------------------------------------------------
def enrich_roadmap_with_ai(
    target_role: str,
    missing_skills: List[str],
    weekly_hours: float = 10.0
) -> Dict[str, Any]:
    """
    Enriches curriculum with concrete GitHub portfolio starter blueprints and interview checklist.
    """
    system_prompt = (
        f"You are a Principal Tech Curriculum Architect. For target role {target_role} and missing skills {', '.join(missing_skills)}, "
        f"generate rich portfolio capstone blueprints and interview checklists. "
        f"Return STRICT JSON only matching:\n"
        f"{{\n"
        f'  "capstone_project": {{\n'
        f'    "title": "Project Title",\n'
        f'    "tech_stack": "Tools",\n'
        f'    "architecture_summary": "Architecture explanation",\n'
        f'    "github_deliverables": ["Deliverable 1", "Deliverable 2", "Deliverable 3"]\n'
        f'  }},\n'
        f'  "interview_mastery_checklist": ["Concept 1", "Concept 2", "Concept 3"],\n'
        f'  "recommended_certifications": ["Cert 1", "Cert 2"]\n'
        f"}}"
    )

    res = ai_client.complete(
        [{"role": "system", "content": system_prompt}, {"role": "user", "content": "Enrich roadmap"}],
        temperature=0.5,
        max_tokens=900
    )

    if res.get("success"):
        try:
            clean_json = re.sub(r"^```(?:json)?\s*", "", res["content"].strip())
            clean_json = re.sub(r"\s*```$", "", clean_json.strip())
            parsed = json.loads(clean_json)
            parsed["source"] = "openrouter-llm"
            return parsed
        except Exception:
            pass

    return {
        "capstone_project": {
            "title": f"Production-Grade {target_role} Analytics Engine",
            "tech_stack": f"{', '.join(missing_skills[:3]) if missing_skills else 'Python, SQL, Cloud'}, FastAPI, Docker",
            "architecture_summary": "End-to-end data pipeline: from raw data ingestion to automated model training, validation, and containerized REST serving.",
            "github_deliverables": [
                "Automated data cleansing script with schema validation",
                "Supervised model training pipeline with cross-validation logging",
                "FastAPI REST microservice with interactive OpenAPI docs",
                "Dockerfile and docker-compose orchestration file"
            ]
        },
        "interview_mastery_checklist": [
            f"Explain bias-variance tradeoff in context of {target_role}",
            f"Demonstrate how to write window functions and complex queries",
            "Articulate model explainability using SHAP or feature importance",
            "Explain CI/CD testing strategies for machine learning pipelines"
        ],
        "recommended_certifications": [
            "AWS Certified Machine Learning - Specialty",
            "DeepLearning.AI TensorFlow / PyTorch Developer Certificate",
            "Databricks Certified Associate Data Engineer"
        ],
        "source": "talenttrail-heuristic-engine"
    }


def check_ai_status() -> Dict[str, Any]:
    """Health check for AI provider status."""
    return {
        "provider": "OpenRouter",
        "configured_key": bool(settings.OPENROUTER_API_KEY),
        "key_prefix": settings.OPENROUTER_API_KEY[:10] + "..." if settings.OPENROUTER_API_KEY else "None",
        "default_model": settings.DEFAULT_AI_MODEL,
        "available_models": settings.FALLBACK_AI_MODELS,
        "status": "active"
    }
