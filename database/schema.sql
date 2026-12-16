-- TalentTrail SQLite Schema

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    full_name TEXT,
    email TEXT,
    current_role TEXT,
    target_role TEXT,
    experience_years REAL DEFAULT 0.0,
    location TEXT,
    consent_given INTEGER DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id INTEGER,
    skill_name TEXT NOT NULL,
    proficiency_level TEXT DEFAULT 'Intermediate',
    verified_by_resume INTEGER DEFAULT 0,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    job_id TEXT NOT NULL,
    job_title TEXT,
    company TEXT,
    salary_min REAL,
    salary_max REAL,
    location TEXT,
    saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS career_simulations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    simulation_name TEXT,
    base_skills TEXT,
    added_skills TEXT,
    original_matches INTEGER,
    simulated_matches INTEGER,
    delta_matches INTEGER,
    top_gained_roles TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS learning_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    skill_name TEXT NOT NULL,
    status TEXT DEFAULT 'In Progress',
    estimated_hours REAL DEFAULT 10.0,
    completed_hours REAL DEFAULT 0.0,
    notes TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS uploaded_dataset_metadata (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT,
    upload_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total_rows INTEGER,
    valid_rows INTEGER,
    invalid_rows INTEGER,
    columns_detected TEXT,
    data_source_type TEXT
);

CREATE TABLE IF NOT EXISTS model_evaluation_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    model_type TEXT NOT NULL,
    algorithm_name TEXT NOT NULL,
    dataset_hash_or_name TEXT,
    hyperparameters TEXT,
    metrics TEXT,
    trained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
