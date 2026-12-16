"""
TalentTrail FastAPI Backend Configuration
"""

import os

class Settings:
    PROJECT_NAME: str = "TalentTrail Career Intelligence API"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api"
    
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    DATA_DIR = os.path.join(BASE_DIR, "data")
    SAMPLE_DATA_PATH = os.path.join(DATA_DIR, "sample_jobs.csv")
    DATABASE_URL: str = f"sqlite:///{os.path.join(BASE_DIR, 'database', 'talenttrail_orm.db')}"
    
    # OpenRouter LLM Configuration
    OPENROUTER_API_KEY: str = os.getenv(
        "OPENROUTER_API_KEY", 
        ""
    )
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    DEFAULT_AI_MODEL: str = "cohere/north-mini-code:free"
    FALLBACK_AI_MODELS: list = [
        "cohere/north-mini-code:free",
        "liquid/lfm-3-1.7b:free",
        "nvidia/nemotron-3.5-lightning:free",
        "particle-ai/particle-1:free",
        "google/gemma-4-31b-it:free"
    ]
    
    CORS_ORIGINS = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:8501",
        "*"
    ]

settings = Settings()
