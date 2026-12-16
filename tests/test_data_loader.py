"""
Automated Unit Tests for TalentTrail Data Loading and Column Mapping
"""

import io
import pytest
import pandas as pd
from src.data_loader import (
    detect_column_mapping, apply_column_mapping,
    load_dataset_from_csv, load_sample_dataset
)


def test_column_mapping_synonyms():
    # Test synonym detection
    sample_cols = ["Job_Name", "Organization", "Place", "Required_Skills", "Min_Pay", "Max_Pay", "Exp_Years"]
    mapping = detect_column_mapping(sample_cols)
    
    assert mapping["job_title"] == "Job_Name"
    assert mapping["company"] == "Organization"
    assert mapping["location"] == "Place"
    assert mapping["skills"] == "Required_Skills"
    assert mapping["salary_min"] == "Min_Pay"
    assert mapping["salary_max"] == "Max_Pay"
    assert mapping["experience"] == "Exp_Years"


def test_apply_column_mapping():
    df_raw = pd.DataFrame({
        "role": ["Data Scientist", "ML Engineer"],
        "employer": ["Corp A", "Corp B"],
        "tech": ["Python, SQL", "PyTorch, Docker"]
    })
    mapping = {"job_title": "role", "company": "employer", "skills": "tech"}
    df_mapped = apply_column_mapping(df_raw, mapping)

    assert "job_title" in df_mapped.columns
    assert "company" in df_mapped.columns
    assert "skills" in df_mapped.columns
    assert len(df_mapped) == 2
    assert df_mapped.loc[0, "job_title"] == "Data Scientist"


def test_load_sample_dataset():
    df, stats = load_sample_dataset()
    assert not df.empty
    assert len(df) >= 1000
    assert stats["is_synthetic"] is True
    assert "job_title" in df.columns
    assert "skills" in df.columns


def test_empty_csv_handling():
    csv_str = "job_title,company,skills\n"
    df, mapping, stats = load_dataset_from_csv(io.StringIO(csv_str))
    assert len(df) == 0
    assert stats["initial_rows"] == 0
