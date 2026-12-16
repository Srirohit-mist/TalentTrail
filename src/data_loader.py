"""
TalentTrail Data Loader & Column Mapping Module
Handles CSV ingestion, flexible column schema matching, and synthetic/sample dataset access.
"""

import os
import re
import pandas as pd
import numpy as np
from typing import Dict, Tuple, Optional, List, Union, Any
import io

STANDARD_COLUMNS = [
    "job_id",
    "job_title",
    "company",
    "location",
    "industry",
    "skills",
    "salary_min",
    "salary_max",
    "currency",
    "experience",
    "job_description",
    "employment_type",
    "posted_date",
    "remote_status"
]

COLUMN_SYNONYMS = {
    "job_id": ["id", "job_id", "jobid", "posting_id", "position_id", "req_id", "code"],
    "job_title": ["job_title", "title", "role", "position", "job_name", "designation", "job_role"],
    "company": ["company", "company_name", "employer", "organization", "firm", "business"],
    "location": ["location", "city", "place", "work_location", "country", "job_location", "region"],
    "industry": ["industry", "sector", "domain", "business_vertical", "field", "category"],
    "skills": ["skills", "skill", "technologies", "tech_stack", "required_skills", "key_skills", "competencies"],
    "salary_min": ["salary_min", "min_salary", "min_sal", "min_pay", "minpay", "salary_from", "base_min", "pay_min", "paymin", "starting_pay"],
    "salary_max": ["salary_max", "max_salary", "max_sal", "max_pay", "maxpay", "salary_to", "base_max", "pay_max", "paymax", "ending_pay"],
    "currency": ["currency", "curr", "pay_currency", "currency_code"],
    "experience": ["experience", "exp", "years_experience", "exp_years", "min_experience", "experience_required"],
    "job_description": ["job_description", "description", "details", "desc", "job_details", "summary", "job_summary"],
    "employment_type": ["employment_type", "type", "job_type", "work_type", "contract_type"],
    "posted_date": ["posted_date", "date", "post_date", "date_posted", "published_date", "created_date"],
    "remote_status": ["remote_status", "remote", "is_remote", "work_mode", "workplace_type", "telecommute"]
}


def detect_column_mapping(df_columns: List[str]) -> Dict[str, Optional[str]]:
    """
    Intelligently maps candidate DataFrame columns to standard TalentTrail fields.
    Returns a dict {standard_col: matched_candidate_col or None}.
    """
    mapping: Dict[str, Optional[str]] = {col: None for col in STANDARD_COLUMNS}
    cleaned_df_cols = {col: re.sub(r"[^a-z0-9_]", "", col.lower().strip()) for col in df_columns}
    
    used_df_cols = set()

    # Exact or synonym matching
    for std_col, synonyms in COLUMN_SYNONYMS.items():
        # First check exact normalized match
        for df_col, clean_name in cleaned_df_cols.items():
            if df_col in used_df_cols:
                continue
            if clean_name in synonyms:
                mapping[std_col] = df_col
                used_df_cols.add(df_col)
                break
        
        # If not found, check partial/substring match
        if mapping[std_col] is None:
            for df_col, clean_name in cleaned_df_cols.items():
                if df_col in used_df_cols:
                    continue
                for syn in synonyms:
                    if syn in clean_name or clean_name in syn:
                        mapping[std_col] = df_col
                        used_df_cols.add(df_col)
                        break
                if mapping[std_col] is not None:
                    break

    return mapping


def apply_column_mapping(df: pd.DataFrame, mapping: Dict[str, Optional[str]]) -> pd.DataFrame:
    """
    Renames mapped columns in df to standard column names and ensures standard columns exist.
    """
    df_copy = df.copy()
    rename_dict = {}
    for std_col, orig_col in mapping.items():
        if orig_col and orig_col in df_copy.columns:
            rename_dict[orig_col] = std_col
            
    df_mapped = df_copy.rename(columns=rename_dict)
    
    # Fill missing standard columns with None/NaN
    for col in STANDARD_COLUMNS:
        if col not in df_mapped.columns:
            df_mapped[col] = np.nan
            
    return df_mapped[STANDARD_COLUMNS]


def load_dataset_from_csv(file_or_path: Union[str, io.BytesIO], 
                          custom_mapping: Optional[Dict[str, str]] = None) -> Tuple[pd.DataFrame, Dict[str, Optional[str]], Dict[str, Any]]:
    """
    Loads raw CSV, runs column detection, applies mapping, and returns (standardized_df, mapping_used, load_stats).
    """
    if isinstance(file_or_path, str):
        df_raw = pd.read_csv(file_or_path)
        source_name = os.path.basename(file_or_path)
    else:
        df_raw = pd.read_csv(file_or_path)
        source_name = getattr(file_or_path, "name", "Uploaded_CSV")

    initial_rows = len(df_raw)
    initial_cols = list(df_raw.columns)
    
    mapping = detect_column_mapping(initial_cols)
    if custom_mapping:
        mapping.update(custom_mapping)

    df_standard = apply_column_mapping(df_raw, mapping)
    
    stats = {
        "source_name": source_name,
        "initial_rows": initial_rows,
        "initial_columns": initial_cols,
        "mapped_columns_count": sum(1 for v in mapping.values() if v is not None),
        "unmapped_columns": [c for c in initial_cols if c not in mapping.values()]
    }

    return df_standard, mapping, stats


def get_sample_dataset_path() -> str:
    """Returns absolute path to sample synthetic dataset."""
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base_dir, "data", "sample_jobs.csv")


def load_sample_dataset() -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Loads default demonstration dataset.
    Clearly marks records with metadata indicating it is a demonstration dataset.
    """
    path = get_sample_dataset_path()
    if not os.path.exists(path):
        from src.data_generator import generate_synthetic_dataset
        df_gen = generate_synthetic_dataset(n_samples=1200)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        df_gen.to_csv(path, index=False)
        
    df, mapping, stats = load_dataset_from_csv(path)
    stats["is_synthetic"] = True
    stats["dataset_label"] = "SYNTHETIC DEMONSTRATION DATASET (Not live market data)"
    return df, stats
