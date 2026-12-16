"""
TalentTrail Comprehensive Model Evaluation Suite
Demonstrates FDS Module 6 concepts:
- Regression Metrics: MAE, MSE, RMSE, R²
- Classification Metrics: Accuracy, Precision, Recall, F1, Confusion Matrix
- Clustering Metrics: Davies-Bouldin, Calinski-Harabasz, Silhouette
- Ranking Metrics: Precision@K, Recall@K, Mean Average Precision (MAP)
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple
from sklearn.metrics import (
    mean_absolute_error, mean_squared_error, r2_score,
    accuracy_score, precision_score, recall_score, f1_score, confusion_matrix,
    silhouette_score, davies_bouldin_score, calinski_harabasz_score
)


def evaluate_regression_model(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    """Calculates all key regression performance metrics."""
    mae = mean_absolute_error(y_true, y_pred)
    mse = mean_squared_error(y_true, y_pred)
    rmse = np.sqrt(mse)
    r2 = r2_score(y_true, y_pred)

    return {
        "MAE": round(float(mae), 2),
        "MSE": round(float(mse), 2),
        "RMSE": round(float(rmse), 2),
        "R2": round(float(r2), 4)
    }


def evaluate_classification_model(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, Any]:
    """Calculates classification evaluation metrics and confusion matrix."""
    acc = accuracy_score(y_true, y_pred)
    prec = precision_score(y_true, y_pred, average="weighted", zero_division=0)
    rec = recall_score(y_true, y_pred, average="weighted", zero_division=0)
    f1 = f1_score(y_true, y_pred, average="weighted", zero_division=0)
    cm = confusion_matrix(y_true, y_pred).tolist()

    return {
        "accuracy": round(float(acc), 4),
        "precision": round(float(prec), 4),
        "recall": round(float(rec), 4),
        "f1_score": round(float(f1), 4),
        "confusion_matrix": cm
    }


def evaluate_clustering_model(X: np.ndarray, labels: np.ndarray) -> Dict[str, float]:
    """Calculates unsupervised clustering metrics."""
    n_labels = len(np.unique(labels))
    if n_labels <= 1 or n_labels >= len(X):
        return {
            "silhouette_score": 0.0,
            "davies_bouldin_index": 0.0,
            "calinski_harabasz_score": 0.0
        }

    sil = silhouette_score(X, labels)
    db = davies_bouldin_score(X, labels)
    ch = calinski_harabasz_score(X, labels)

    return {
        "silhouette_score": round(float(sil), 4),
        "davies_bouldin_index": round(float(db), 4),
        "calinski_harabasz_score": round(float(ch), 2)
    }
