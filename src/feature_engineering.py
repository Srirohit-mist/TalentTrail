"""
TalentTrail Feature Engineering & Dimensionality Reduction Module
Demonstrates FDS Module 4 concepts: TF-IDF feature extraction, scaling,
PCA, TruncatedSVD, t-SNE, and LDA (Linear Discriminant Analysis) with documented limitations.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple, Optional, List
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import PCA, TruncatedSVD
from sklearn.manifold import TSNE
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.preprocessing import StandardScaler


class JobFeatureExtractor:
    """
    Constructs high-dimensional text & tabular features for machine learning,
    clustering, and recommendation engines.
    """
    def __init__(self, max_tfidf_features: int = 150):
        self.max_tfidf_features = max_tfidf_features
        self.tfidf_vectorizer = TfidfVectorizer(
            stop_words="english",
            max_features=max_tfidf_features,
            token_pattern=r"(?u)\b[a-zA-Z0-9_\+#\.]+\b"
        )
        self.scaler = StandardScaler()
        self.is_fitted = False

    def fit_transform(self, df: pd.DataFrame) -> Tuple[np.ndarray, List[str]]:
        """Fits vectorizers on job descriptions and skills, returning feature matrix and column names."""
        corpus = (df["skills_clean"].fillna("") + " " + df["job_description_clean"].fillna("")).tolist()
        tfidf_mat = self.tfidf_vectorizer.fit_transform(corpus).toarray()
        tfidf_cols = [f"tfidf_{w}" for w in self.tfidf_vectorizer.get_feature_names_out()]

        # Numeric features
        exp_vals = df["experience_years"].fillna(0.0).values.reshape(-1, 1)
        skill_counts = df["skill_count"].fillna(0).values.reshape(-1, 1)
        
        numeric_raw = np.hstack([exp_vals, skill_counts])
        numeric_scaled = self.scaler.fit_transform(numeric_raw)
        numeric_cols = ["exp_scaled", "skill_count_scaled"]

        combined_mat = np.hstack([tfidf_mat, numeric_scaled])
        all_cols = tfidf_cols + numeric_cols
        
        self.is_fitted = True
        return combined_mat, all_cols

    def transform_text(self, text: str) -> np.ndarray:
        """Transforms single query or resume text into the fitted TF-IDF feature space."""
        if not self.is_fitted:
            raise ValueError("Feature extractor must be fitted before transform.")
        return self.tfidf_vectorizer.transform([text]).toarray()


def compute_pca_reduction(feature_matrix: np.ndarray, n_components: int = 2) -> Dict[str, Any]:
    """
    Applies Principal Component Analysis (PCA) to project high-dimensional features.
    Returns 2D/3D coordinates and explained variance ratios.
    """
    n_comp = min(n_components, feature_matrix.shape[1], feature_matrix.shape[0])
    pca = PCA(n_components=n_comp, random_state=42)
    coords = pca.fit_transform(feature_matrix)
    
    exp_var = [round(float(v), 4) for v in pca.explained_variance_ratio_]
    cum_var = round(float(np.sum(pca.explained_variance_ratio_)), 4)

    return {
        "coords": coords,
        "explained_variance_ratio": exp_var,
        "cumulative_variance": cum_var,
        "n_components": n_comp,
        "method": "PCA",
        "limitations": (
            "PCA assumes linear relationships between features, is sensitive to outliers and feature scaling, "
            "and produces orthogonal linear axes that do not capture non-linear manifold topologies."
        )
    }


def compute_tsne_reduction(feature_matrix: np.ndarray, n_components: int = 2,
                           perplexity: float = 30.0) -> Dict[str, Any]:
    """
    Applies t-Distributed Stochastic Neighbor Embedding (t-SNE) for non-linear manifold projection.
    """
    n_samples = feature_matrix.shape[0]
    # Perplexity must be less than n_samples
    actual_perp = min(perplexity, max(5.0, (n_samples - 1) / 3.0))
    
    tsne = TSNE(
        n_components=n_components,
        perplexity=actual_perp,
        random_state=42,
        max_iter=750,
        init="pca",
        learning_rate="auto"
    )
    coords = tsne.fit_transform(feature_matrix)
    
    return {
        "coords": coords,
        "perplexity": actual_perp,
        "method": "t-SNE",
        "limitations": (
            "t-SNE is non-deterministic, does not preserve global distances (cluster distances on the plot "
            "do not imply true metric distances in skill space), and cannot readily project unseen new resumes "
            "without refitting."
        )
    }


def compute_svd_reduction(sparse_or_dense_matrix: np.ndarray, n_components: int = 2) -> Dict[str, Any]:
    """
    Applies Truncated Singular Value Decomposition (SVD) for Latent Semantic Analysis.
    """
    n_comp = min(n_components, sparse_or_dense_matrix.shape[1] - 1)
    svd = TruncatedSVD(n_components=n_comp, random_state=42)
    coords = svd.fit_transform(sparse_or_dense_matrix)
    
    return {
        "coords": coords,
        "explained_variance_ratio": [round(float(v), 4) for v in svd.explained_variance_ratio_],
        "method": "TruncatedSVD",
        "limitations": (
            "SVD identifies linear latent concepts from co-occurrence structures but ignores non-linear "
            "context and can be dominated by high-frequency non-informative terms if not properly IDF-weighted."
        )
    }


def compute_lda_reduction(feature_matrix: np.ndarray, target_labels: np.ndarray,
                          n_components: int = 2) -> Dict[str, Any]:
    """
    Applies Linear Discriminant Analysis (LDA) for supervised dimensionality reduction.
    Finds axes that maximize inter-class separation relative to intra-class variance.
    """
    classes = np.unique(target_labels)
    n_classes = len(classes)
    if n_classes < 2:
        return {"error": "LDA requires at least 2 target classes."}

    max_comp = min(n_components, n_classes - 1, feature_matrix.shape[1])
    if max_comp < 1:
        return {"error": "Not enough degrees of freedom for LDA."}

    lda = LinearDiscriminantAnalysis(n_components=max_comp)
    coords = lda.fit_transform(feature_matrix, target_labels)
    
    return {
        "coords": coords,
        "explained_variance_ratio": [round(float(v), 4) for v in lda.explained_variance_ratio_],
        "method": "LDA (Supervised)",
        "limitations": (
            "LDA requires ground truth class labels, assumes normally distributed classes with identical "
            "covariance matrices (homoscedasticity), and is restricted to at most (C - 1) discriminant dimensions."
        )
    }
