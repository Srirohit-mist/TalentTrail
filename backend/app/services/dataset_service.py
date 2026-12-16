"""
TalentTrail Dataset Service
Loads and caches preprocessed dataset, tracks data health, and provides geocoding lookups.
"""

import os
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional, Tuple
from src.data_loader import load_sample_dataset, load_dataset_from_csv
from src.preprocessing import preprocess_dataset
from src.data_quality import evaluate_data_quality

CITY_COORDINATES = {
    "Bengaluru, Karnataka": {"lat": 12.9716, "lon": 77.5946, "country": "India"},
    "Hyderabad, Telangana": {"lat": 17.3850, "lon": 78.4867, "country": "India"},
    "Pune, Maharashtra": {"lat": 18.5204, "lon": 73.8567, "country": "India"},
    "Mumbai, Maharashtra": {"lat": 19.0760, "lon": 72.8777, "country": "India"},
    "Delhi NCR (Gurgaon / Noida)": {"lat": 28.4595, "lon": 77.0266, "country": "India"},
    "Chennai, Tamil Nadu": {"lat": 13.0827, "lon": 80.2707, "country": "India"},
    "Kolkata, West Bengal": {"lat": 22.5726, "lon": 88.3639, "country": "India"},
    "Ahmedabad, Gujarat": {"lat": 23.0225, "lon": 72.5714, "country": "India"},
    "Remote (India)": {"lat": 20.5937, "lon": 78.9629, "country": "India"},
    "San Francisco, CA": {"lat": 37.7749, "lon": -122.4194, "country": "USA"},
    "London, UK": {"lat": 51.5074, "lon": -0.1278, "country": "United Kingdom"},
    "Singapore": {"lat": 1.3521, "lon": 103.8198, "country": "Singapore"}
}


class DatasetService:
    _instance = None

    def __init__(self):
        self.df_raw: Optional[pd.DataFrame] = None
        self.df_clean: Optional[pd.DataFrame] = None
        self.data_audit: Dict[str, Any] = {}
        self.stats: Dict[str, Any] = {}
        self.load_default()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = DatasetService()
        return cls._instance

    def load_default(self):
        """Loads and pre-processes default demonstration dataset."""
        raw, stats = load_sample_dataset()
        clean, audit = preprocess_dataset(raw)
        self.df_raw = raw
        self.df_clean = clean
        self.data_audit = audit
        self.stats = stats
        self.stats["is_synthetic"] = True
        self.stats["dataset_label"] = "SYNTHETIC DEMONSTRATION DATASET (Not live market data)"

    def load_user_csv(self, file_path_or_bytes) -> Tuple[bool, str]:
        """Loads uploaded user CSV, applies schema mapping, and runs preprocessing."""
        try:
            raw, mapping, stats = load_dataset_from_csv(file_path_or_bytes)
            clean, audit = preprocess_dataset(raw)
            if clean.empty:
                return False, "Uploaded dataset contains zero valid records after cleaning."
            self.df_raw = raw
            self.df_clean = clean
            self.data_audit = audit
            self.stats = stats
            self.stats["is_synthetic"] = False
            self.stats["dataset_label"] = f"USER UPLOADED DATASET ({stats.get('source_name', 'CSV')})"
            return True, f"Successfully processed {len(clean)} job records."
        except Exception as e:
            return False, f"Failed to ingest CSV: {str(e)}"

    def get_df(self) -> pd.DataFrame:
        if self.df_clean is None or self.df_clean.empty:
            self.load_default()
        return self.df_clean

    def get_quality(self) -> Dict[str, Any]:
        return evaluate_data_quality(self.get_df())


dataset_service = DatasetService.get_instance()
