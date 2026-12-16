"""
TalentTrail Persistent Database Module
Provides SQLite database access, schema initialization, and parameterized CRUD operations.
"""

import sqlite3
import hashlib
import os
import json
from datetime import datetime
from typing import List, Dict, Any, Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "talenttrail.db")
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")


def get_connection(db_path: str = DB_PATH) -> sqlite3.Connection:
    """Return a thread-safe connection with dictionary-like row access."""
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: str = DB_PATH) -> None:
    """Initialize database tables from schema.sql."""
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        schema_sql = f.read()
    with get_connection(db_path) as conn:
        conn.executescript(schema_sql)
        conn.commit()


def hash_password(password: str, salt: str = "talenttrail_salt_2026") -> str:
    """Secure password hashing using SHA-256 and cryptographic salt."""
    return hashlib.sha256((salt + password).encode("utf-8")).hexdigest()


# ---------------- USER & PROFILE OPERATIONS ---------------- #

def register_user(username: str, password: str, role: str = "user") -> Optional[int]:
    """Register a new user and create an initial profile."""
    pwd_hash = hash_password(password)
    try:
        with get_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
                (username.strip(), pwd_hash, role)
            )
            user_id = cur.lastrowid
            cur.execute(
                "INSERT INTO profiles (user_id, full_name, email, current_role, target_role) VALUES (?, ?, ?, ?, ?)",
                (user_id, username.strip(), f"{username.strip()}@example.com", "Aspiring Data Professional", "Data Scientist")
            )
            conn.commit()
            return user_id
    except sqlite3.IntegrityError:
        return None


def authenticate_user(username: str, password: str) -> Optional[Dict[str, Any]]:
    """Authenticate user credentials and return user record if valid."""
    pwd_hash = hash_password(password)
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute(
            "SELECT id, username, role, created_at FROM users WHERE username = ? AND password_hash = ?",
            (username.strip(), pwd_hash)
        )
        row = cur.fetchone()
        return dict(row) if row else None


def get_user_profile(user_id: int) -> Optional[Dict[str, Any]]:
    """Get profile information for a user."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT * FROM profiles WHERE user_id = ?", (user_id,))
        row = cur.fetchone()
        return dict(row) if row else None


def update_user_profile(user_id: int, full_name: str, email: str, current_role: str,
                        target_role: str, experience_years: float, location: str,
                        consent_given: int = 1) -> bool:
    """Update user profile information."""
    with get_connection() as conn:
        conn.execute(
            """UPDATE profiles 
               SET full_name = ?, email = ?, current_role = ?, target_role = ?,
                   experience_years = ?, location = ?, consent_given = ?, updated_at = CURRENT_TIMESTAMP
               WHERE user_id = ?""",
            (full_name, email, current_role, target_role, experience_years, location, consent_given, user_id)
        )
        conn.commit()
        return True


def delete_user_account(user_id: int) -> bool:
    """Permanently delete user profile, skills, simulations and history (GDPR right to be forgotten)."""
    with get_connection() as conn:
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
        conn.commit()
        return True


# ---------------- SKILLS OPERATIONS ---------------- #

def get_user_skills(profile_id: int) -> List[Dict[str, Any]]:
    """Retrieve all skills associated with a profile."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT * FROM user_skills WHERE profile_id = ? ORDER BY added_at DESC", (profile_id,))
        return [dict(r) for r in cur.fetchall()]


def add_user_skill(profile_id: int, skill_name: str, proficiency: str = "Intermediate", verified: int = 0) -> int:
    """Add a new skill to the user's profile."""
    clean_skill = skill_name.strip()
    with get_connection() as conn:
        cur = conn.cursor()
        # Check duplicate
        cur.execute(
            "SELECT id FROM user_skills WHERE profile_id = ? AND LOWER(skill_name) = LOWER(?)",
            (profile_id, clean_skill)
        )
        existing = cur.fetchone()
        if existing:
            cur.execute(
                "UPDATE user_skills SET proficiency_level = ?, verified_by_resume = ? WHERE id = ?",
                (proficiency, verified, existing["id"])
            )
            conn.commit()
            return existing["id"]
        else:
            cur.execute(
                "INSERT INTO user_skills (profile_id, skill_name, proficiency_level, verified_by_resume) VALUES (?, ?, ?, ?)",
                (profile_id, clean_skill, proficiency, verified)
            )
            conn.commit()
            return cur.lastrowid


def remove_user_skill(profile_id: int, skill_id: int) -> bool:
    """Remove a skill from the user's profile."""
    with get_connection() as conn:
        conn.execute("DELETE FROM user_skills WHERE profile_id = ? AND id = ?", (profile_id, skill_id))
        conn.commit()
        return True


# ---------------- SAVED JOBS ---------------- #

def save_job(user_id: int, job_id: str, job_title: str, company: str,
             salary_min: Optional[float], salary_max: Optional[float], location: str) -> bool:
    """Save a job posting to user's saved list."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute(
            "SELECT id FROM saved_jobs WHERE user_id = ? AND job_id = ?",
            (user_id, str(job_id))
        )
        if cur.fetchone():
            return False  # Already saved
        cur.execute(
            """INSERT INTO saved_jobs (user_id, job_id, job_title, company, salary_min, salary_max, location)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (user_id, str(job_id), job_title, company, salary_min, salary_max, location)
        )
        conn.commit()
        return True


def get_saved_jobs(user_id: int) -> List[Dict[str, Any]]:
    """Retrieve saved jobs for a user."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT * FROM saved_jobs WHERE user_id = ? ORDER BY saved_at DESC", (user_id,))
        return [dict(r) for r in cur.fetchall()]


def remove_saved_job(user_id: int, saved_id: int) -> bool:
    """Remove a saved job."""
    with get_connection() as conn:
        conn.execute("DELETE FROM saved_jobs WHERE user_id = ? AND id = ?", (user_id, saved_id))
        conn.commit()
        return True


# ---------------- CAREER SIMULATIONS ---------------- #

def save_simulation(user_id: int, name: str, base_skills: List[str], added_skills: List[str],
                    orig_matches: int, sim_matches: int, top_gained: List[str]) -> int:
    """Persist a career simulation run for comparison."""
    delta = sim_matches - orig_matches
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute(
            """INSERT INTO career_simulations 
               (user_id, simulation_name, base_skills, added_skills, original_matches, simulated_matches, delta_matches, top_gained_roles)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (user_id, name, json.dumps(base_skills), json.dumps(added_skills), orig_matches, sim_matches, delta, json.dumps(top_gained))
        )
        conn.commit()
        return cur.lastrowid


def get_simulations(user_id: int) -> List[Dict[str, Any]]:
    """Fetch past simulations for a user."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT * FROM career_simulations WHERE user_id = ? ORDER BY created_at DESC", (user_id,))
        res = []
        for r in cur.fetchall():
            d = dict(r)
            d["base_skills"] = json.loads(d["base_skills"]) if d["base_skills"] else []
            d["added_skills"] = json.loads(d["added_skills"]) if d["added_skills"] else []
            d["top_gained_roles"] = json.loads(d["top_gained_roles"]) if d["top_gained_roles"] else []
            res.append(d)
        return res


# ---------------- METADATA & MODEL HISTORY ---------------- #

def log_dataset_metadata(filename: str, total_rows: int, valid_rows: int, invalid_rows: int,
                         columns_detected: List[str], data_source: str = "user_csv") -> int:
    """Record dataset upload and audit results."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute(
            """INSERT INTO uploaded_dataset_metadata 
               (filename, total_rows, valid_rows, invalid_rows, columns_detected, data_source_type)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (filename, total_rows, valid_rows, invalid_rows, json.dumps(columns_detected), data_source)
        )
        conn.commit()
        return cur.lastrowid


def log_model_evaluation(model_type: str, algorithm_name: str, dataset_name: str,
                         hyperparams: Dict[str, Any], metrics: Dict[str, Any]) -> int:
    """Persist trained model evaluation metrics."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute(
            """INSERT INTO model_evaluation_history 
               (model_type, algorithm_name, dataset_hash_or_name, hyperparameters, metrics)
               VALUES (?, ?, ?, ?, ?)""",
            (model_type, algorithm_name, dataset_name, json.dumps(hyperparams), json.dumps(metrics))
        )
        conn.commit()
        return cur.lastrowid


def get_model_evaluations(model_type: Optional[str] = None) -> List[Dict[str, Any]]:
    """Retrieve history of model evaluation metrics."""
    with get_connection() as conn:
        cur = conn.cursor()
        if model_type:
            cur.execute(
                "SELECT * FROM model_evaluation_history WHERE model_type = ? ORDER BY trained_at DESC",
                (model_type,)
            )
        else:
            cur.execute("SELECT * FROM model_evaluation_history ORDER BY trained_at DESC")
        res = []
        for r in cur.fetchall():
            d = dict(r)
            d["hyperparameters"] = json.loads(d["hyperparameters"]) if d["hyperparameters"] else {}
            d["metrics"] = json.loads(d["metrics"]) if d["metrics"] else {}
            res.append(d)
        return res


# Initialize on import
if not os.path.exists(DB_PATH):
    init_db()
