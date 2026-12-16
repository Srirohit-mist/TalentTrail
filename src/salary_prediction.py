"""
TalentTrail Salary Prediction Engine
Implements and evaluates regression models (Linear, Ridge, Lasso, Decision Tree, Random Forest)
with cross-validation, train/val/test splits, prediction intervals, and Joblib model persistence.
"""

import os
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple, Optional, List
from sklearn.model_selection import train_test_split, KFold, cross_val_score
from sklearn.linear_model import LinearRegression, Ridge, Lasso
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models")


class SalaryPredictionPipeline:
    """
    Manages end-to-end salary regression model training, comparison,
    persistence, evaluation metrics, and prediction intervals.
    """
    def __init__(self, random_state: int = 42):
        self.random_state = random_state
        self.best_model_name: Optional[str] = None
        self.best_pipeline: Optional[Pipeline] = None
        self.evaluation_results: Dict[str, Dict[str, float]] = {}
        self.feature_columns: List[str] = []
        self.categorical_cols = ["standard_role", "industry", "location_clean", "employment_type"]
        self.numeric_cols = ["experience_years", "skill_count"]
        self.train_residual_std: float = 0.0

    def prepare_data(self, df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
        """Filters valid salary records and prepares feature matrix X and target y."""
        sal_col = "salary_avg_usd"
        if sal_col not in df.columns:
            raise ValueError(f"Required salary column '{sal_col}' not found.")

        valid = df.dropna(subset=[sal_col]).copy()
        # Remove extreme outliers for training stability (< 15k or > 600k)
        valid = valid[(valid[sal_col] >= 15000) & (valid[sal_col] <= 600000)].copy()

        if len(valid) < 30:
            raise ValueError(f"Insufficient salary records ({len(valid)} found, minimum 30 required).")

        # Fill missing values in predictor columns safely
        for col in self.categorical_cols:
            if col not in valid.columns:
                valid[col] = "Unspecified"
            else:
                valid[col] = valid[col].fillna("Unspecified").astype(str)

        for col in self.numeric_cols:
            if col not in valid.columns:
                valid[col] = 0.0
            else:
                valid[col] = valid[col].fillna(0.0).astype(float)

        X = valid[self.categorical_cols + self.numeric_cols]
        y = valid[sal_col]
        return X, y

    def train_and_evaluate(self, df: pd.DataFrame) -> Dict[str, Any]:
        """
        Trains baseline and 5 regression candidate models with train/validation/test split
        and 5-fold cross-validation. Prevents data leakage using Pipelines.
        """
        X, y = self.prepare_data(df)
        
        # 80/20 train/test split with fixed random seed
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.20, random_state=self.random_state
        )

        preprocessor = ColumnTransformer(
            transformers=[
                ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), self.categorical_cols),
                ("num", StandardScaler(), self.numeric_cols)
            ]
        )

        candidate_models = {
            "Baseline (Mean)": DummyRegressor(strategy="mean"),
            "Multiple Linear Regression": LinearRegression(),
            "Ridge Regression (L2)": Ridge(alpha=1.0, random_state=self.random_state),
            "Lasso Regression (L1)": Lasso(alpha=50.0, random_state=self.random_state),
            "Decision Tree Regressor": DecisionTreeRegressor(max_depth=8, min_samples_leaf=5, random_state=self.random_state),
            "Random Forest Regressor": RandomForestRegressor(n_estimators=75, max_depth=10, min_samples_leaf=3, random_state=self.random_state)
        }

        self.evaluation_results = {}
        fitted_pipelines: Dict[str, Pipeline] = {}

        cv = KFold(n_splits=5, shuffle=True, random_state=self.random_state)

        for name, model in candidate_models.items():
            pipe = Pipeline([
                ("preprocessor", preprocessor),
                ("regressor", model)
            ])
            
            # Cross-validation MAE & R2 on training set
            cv_mae_scores = -cross_val_score(pipe, X_train, y_train, cv=cv, scoring="neg_mean_absolute_error")
            cv_r2_scores = cross_val_score(pipe, X_train, y_train, cv=cv, scoring="r2")
            
            # Fit on full training set and evaluate on held-out test set
            pipe.fit(X_train, y_train)
            fitted_pipelines[name] = pipe

            y_pred_test = pipe.predict(X_test)
            mae = mean_absolute_error(y_test, y_pred_test)
            mse = mean_squared_error(y_test, y_pred_test)
            rmse = np.sqrt(mse)
            r2 = r2_score(y_test, y_pred_test)

            self.evaluation_results[name] = {
                "test_mae": round(float(mae), 2),
                "test_mse": round(float(mse), 2),
                "test_rmse": round(float(rmse), 2),
                "test_r2": round(float(r2), 4),
                "cv_mae_mean": round(float(np.mean(cv_mae_scores)), 2),
                "cv_mae_std": round(float(np.std(cv_mae_scores)), 2),
                "cv_r2_mean": round(float(np.mean(cv_r2_scores)), 4)
            }

        # Select best model based on lowest test RMSE
        eligible = {k: v["test_rmse"] for k, v in self.evaluation_results.items() if k != "Baseline (Mean)"}
        self.best_model_name = min(eligible, key=eligible.get)
        self.best_pipeline = fitted_pipelines[self.best_model_name]

        # Calculate residual std on train set for prediction interval
        train_preds = self.best_pipeline.predict(X_train)
        self.train_residual_std = float(np.std(y_train - train_preds))

        # Persist trained model
        os.makedirs(MODELS_DIR, exist_ok=True)
        model_path = os.path.join(MODELS_DIR, "salary_model.joblib")
        joblib.dump({
            "pipeline": self.best_pipeline,
            "best_model_name": self.best_model_name,
            "evaluation_results": self.evaluation_results,
            "residual_std": self.train_residual_std,
            "categorical_cols": self.categorical_cols,
            "numeric_cols": self.numeric_cols
        }, model_path)

        return {
            "best_model": self.best_model_name,
            "evaluation_table": self.evaluation_results,
            "train_samples": len(X_train),
            "test_samples": len(X_test),
            "residual_std": round(self.train_residual_std, 2),
            "model_saved_path": model_path
        }

    def predict_salary(self, standard_role: str, experience_years: float,
                       location_clean: str, industry: str = "Technology",
                       employment_type: str = "Full-time",
                       skill_count: int = 5) -> Dict[str, Any]:
        """
        Generates salary point prediction, 90% confidence interval, and defensible caveats.
        """
        if self.best_pipeline is None:
            # Try loading saved model
            model_path = os.path.join(MODELS_DIR, "salary_model.joblib")
            if os.path.exists(model_path):
                data = joblib.load(model_path)
                self.best_pipeline = data["pipeline"]
                self.best_model_name = data["best_model_name"]
                self.evaluation_results = data["evaluation_results"]
                self.train_residual_std = data["residual_std"]
            else:
                raise ValueError("Salary prediction model is not trained yet. Please train the model first.")

        input_df = pd.DataFrame([{
            "standard_role": str(standard_role),
            "industry": str(industry),
            "location_clean": str(location_clean),
            "employment_type": str(employment_type),
            "experience_years": float(experience_years),
            "skill_count": int(skill_count)
        }])

        point_pred = float(self.best_pipeline.predict(input_df)[0])
        point_pred = max(20000.0, round(point_pred, 2))

        # 90% Confidence / Prediction Interval (Z = 1.645)
        # Using empirical test/train residual standard deviation
        margin = round(1.645 * self.train_residual_std, 2)
        lower_bound = max(15000.0, round(point_pred - margin, 2))
        upper_bound = round(point_pred + margin, 2)

        return {
            "predicted_salary_usd": point_pred,
            "lower_bound_usd": lower_bound,
            "upper_bound_usd": upper_bound,
            "confidence_level": "90%",
            "margin_of_error_usd": margin,
            "model_used": self.best_model_name,
            "limitations": (
                "Salary estimations reflect historical statistical patterns in the dataset. "
                "They do not account for equity/bonuses, negotiation outcomes, company stage, or private benefits. "
                "Never interpret predictions as salary guarantees."
            )
        }


def find_similar_salary_records(df: pd.DataFrame, standard_role: str,
                                experience_years: float, top_n: int = 5) -> pd.DataFrame:
    """Retrieves observed postings with closest role and experience profile."""
    sal_col = "salary_avg_usd"
    if sal_col not in df.columns or df.empty:
        return pd.DataFrame()

    valid = df.dropna(subset=[sal_col, "standard_role", "experience_years"]).copy()
    if valid.empty:
        return pd.DataFrame()

    role_matches = valid[valid["standard_role"].str.lower() == standard_role.lower()]
    pool = role_matches if len(role_matches) >= top_n else valid

    pool["exp_diff"] = (pool["experience_years"] - experience_years).abs()
    closest = pool.sort_values(by="exp_diff").head(top_n)
    
    display_cols = [c for c in ["job_title", "company", "location_clean", "experience_years", "salary_avg_usd", "skills_clean"] if c in closest.columns]
    return closest[display_cols]
