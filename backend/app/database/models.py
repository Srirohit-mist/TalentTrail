"""
SQLAlchemy ORM Data Models for TalentTrail Full-Stack Application
"""

import json
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database.connection import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=True)
    password_hash = Column(String(128), nullable=False)
    role = Column(String(20), default="candidate")
    created_at = Column(DateTime, default=datetime.utcnow)

    profile = relationship("Profile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    saved_jobs = relationship("SavedJob", back_populates="user", cascade="all, delete-orphan")
    applications = relationship("JobApplication", back_populates="user", cascade="all, delete-orphan")
    simulations = relationship("CareerSimulation", back_populates="user", cascade="all, delete-orphan")
    milestones = relationship("LearningMilestone", back_populates="user", cascade="all, delete-orphan")


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    full_name = Column(String(100), default="Alex Chen")
    current_role = Column(String(100), default="Aspiring Data Professional")
    target_role = Column(String(100), default="Data Scientist")
    experience_years = Column(Float, default=2.5)
    location = Column(String(100), default="San Francisco, CA")
    consent_given = Column(Boolean, default=True)
    skills_json = Column(Text, default='["Python", "SQL", "Machine Learning", "Pandas", "Scikit-learn", "Git"]')
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="profile")


class SavedJob(Base):
    __tablename__ = "saved_jobs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    job_id = Column(String(50), nullable=False)
    title = Column(String(150), nullable=False)
    company = Column(String(100), nullable=False)
    location = Column(String(100), nullable=True)
    salary_min = Column(Float, nullable=True)
    salary_max = Column(Float, nullable=True)
    saved_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="saved_jobs")


class JobApplication(Base):
    __tablename__ = "job_applications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    job_id = Column(String(50), nullable=False)
    title = Column(String(150), nullable=False)
    company = Column(String(100), nullable=False)
    status = Column(String(30), default="Applied")  # Saved, Applied, Interviewing, Offered, Rejected
    notes = Column(Text, nullable=True)
    applied_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="applications")


class CareerSimulation(Base):
    __tablename__ = "career_simulations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(120), nullable=False)
    base_skills_json = Column(Text, default="[]")
    added_skills_json = Column(Text, default="[]")
    original_matches = Column(Integer, default=0)
    simulated_matches = Column(Integer, default=0)
    delta_matches = Column(Integer, default=0)
    top_gained_json = Column(Text, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="simulations")


class LearningMilestone(Base):
    __tablename__ = "learning_milestones"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_name = Column(String(60), nullable=False)
    milestone_title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    estimated_hours = Column(Float, default=10.0)
    completed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="milestones")


class DatasetMetadata(Base):
    __tablename__ = "dataset_metadata"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(150), nullable=False)
    total_rows = Column(Integer, default=0)
    valid_rows = Column(Integer, default=0)
    invalid_rows = Column(Integer, default=0)
    columns_json = Column(Text, default="[]")
    source_type = Column(String(50), default="synthetic_demonstration")
    uploaded_at = Column(DateTime, default=datetime.utcnow)
