"""
TalentTrail Career Neighbourhood Explorer & Clustering Module
Implements K-Means and Hierarchical Agglomerative Clustering on multi-dimensional skill profiles.
Computes Davies-Bouldin, Calinski-Harabasz, and Silhouette cluster evaluation metrics.
Provides PCA & t-SNE 2D coordinates and role transition pathways.
"""

import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple, Optional
from collections import Counter
from sklearn.cluster import KMeans, AgglomerativeClustering
from sklearn.metrics import silhouette_score, davies_bouldin_score, calinski_harabasz_score
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sklearn.feature_extraction.text import TfidfVectorizer


class CareerClusterAnalyzer:
    """
    Groups career postings into skill neighbourhoods and analyzes inter-cluster transitions.
    """
    def __init__(self, n_clusters: int = 5, random_state: int = 42):
        self.n_clusters = n_clusters
        self.random_state = random_state
        self.vectorizer = TfidfVectorizer(max_features=100, stop_words="english")
        self.scaler = StandardScaler()
        self.kmeans_model: Optional[KMeans] = None
        self.hierarchical_model: Optional[AgglomerativeClustering] = None
        self.feature_matrix: Optional[np.ndarray] = None
        self.cluster_labels: Optional[np.ndarray] = None
        self.pca_coords: Optional[np.ndarray] = None
        self.tsne_coords: Optional[np.ndarray] = None
        self.metrics: Dict[str, float] = {}
        self.cluster_summaries: List[Dict[str, Any]] = []

    def fit(self, df: pd.DataFrame, method: str = "kmeans") -> Dict[str, Any]:
        """Fits clustering on skill text and numeric experience."""
        if len(df) < self.n_clusters:
            raise ValueError(f"Need at least {self.n_clusters} samples to cluster.")

        # Text features
        skills_corpus = df["skills_clean"].fillna("").tolist()
        tfidf_mat = self.vectorizer.fit_transform(skills_corpus).toarray()

        # Numeric features
        exp = df["experience_years"].fillna(0.0).values.reshape(-1, 1)
        sal = df["salary_avg_usd"].fillna(df["salary_avg_usd"].median() if "salary_avg_usd" in df.columns and df["salary_avg_usd"].notna().any() else 80000.0).values.reshape(-1, 1)
        scaled_nums = self.scaler.fit_transform(np.hstack([exp, sal]))

        self.feature_matrix = np.hstack([tfidf_mat, scaled_nums])

        if method.lower() == "hierarchical":
            self.hierarchical_model = AgglomerativeClustering(
                n_clusters=self.n_clusters, metric="euclidean", linkage="ward"
            )
            self.cluster_labels = self.hierarchical_model.fit_predict(self.feature_matrix)
        else:
            self.kmeans_model = KMeans(
                n_clusters=self.n_clusters, random_state=self.random_state, n_init=10
            )
            self.cluster_labels = self.kmeans_model.fit_predict(self.feature_matrix)

        # Compute cluster evaluation metrics
        sil = silhouette_score(self.feature_matrix, self.cluster_labels) if len(np.unique(self.cluster_labels)) > 1 else 0.0
        db = davies_bouldin_score(self.feature_matrix, self.cluster_labels) if len(np.unique(self.cluster_labels)) > 1 else 0.0
        ch = calinski_harabasz_score(self.feature_matrix, self.cluster_labels) if len(np.unique(self.cluster_labels)) > 1 else 0.0

        self.metrics = {
            "silhouette_score": round(float(sil), 4),
            "davies_bouldin_index": round(float(db), 4),
            "calinski_harabasz_score": round(float(ch), 2)
        }

        # PCA 2D coordinates for visual mapping
        pca = PCA(n_components=2, random_state=self.random_state)
        self.pca_coords = pca.fit_transform(self.feature_matrix)
        pca_var = [round(float(v), 3) for v in pca.explained_variance_ratio_]

        # t-SNE 2D coordinates for non-linear neighborhood projection
        perp = min(30.0, max(5.0, (len(df) - 1) / 3.0))
        tsne = TSNE(n_components=2, perplexity=perp, random_state=self.random_state, max_iter=600)
        self.tsne_coords = tsne.fit_transform(self.feature_matrix)

        # Build cluster summaries
        df_clustered = df.copy()
        df_clustered["cluster"] = self.cluster_labels
        df_clustered["pca_x"] = self.pca_coords[:, 0]
        df_clustered["pca_y"] = self.pca_coords[:, 1]
        df_clustered["tsne_x"] = self.tsne_coords[:, 0]
        df_clustered["tsne_y"] = self.tsne_coords[:, 1]

        self.cluster_summaries = []
        for c_id in range(self.n_clusters):
            c_df = df_clustered[df_clustered["cluster"] == c_id]
            if c_df.empty:
                continue

            # Dominant roles
            top_roles = c_df["standard_role"].value_counts().head(3).to_dict()
            lead_role = list(top_roles.keys())[0] if top_roles else "Specialist"

            # Dominant skills
            skill_counter = Counter()
            for s_list in c_df["skill_list"]:
                if isinstance(s_list, list):
                    skill_counter.update(s_list)
            top_skills = [k for k, _ in skill_counter.most_common(6)]

            avg_exp = round(float(c_df["experience_years"].mean()), 1)
            avg_sal = round(float(c_df["salary_avg_usd"].dropna().mean()), 0) if c_df["salary_avg_usd"].notna().any() else 0.0

            self.cluster_summaries.append({
                "cluster_id": c_id,
                "label": f"Cluster {c_id + 1}: {lead_role} Domain",
                "lead_role": lead_role,
                "size": len(c_df),
                "pct_of_total": round(len(c_df) / len(df) * 100, 1),
                "avg_experience_yrs": avg_exp,
                "avg_salary_usd": avg_sal,
                "top_skills": top_skills,
                "top_roles": top_roles
            })

        return {
            "method": method,
            "n_clusters": self.n_clusters,
            "metrics": self.metrics,
            "pca_variance": pca_var,
            "cluster_summaries": self.cluster_summaries,
            "clustered_df": df_clustered
        }


def recommend_role_transitions(current_role: str, cluster_summaries: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Identifies realistic career transitions based on adjacent skill cluster overlaps.
    """
    transitions = []
    # Identify which cluster corresponds to current_role
    current_cluster = None
    for c in cluster_summaries:
        if current_role.lower() in [r.lower() for r in c["top_roles"].keys()]:
            current_cluster = c
            break

    if not current_cluster and cluster_summaries:
        current_cluster = cluster_summaries[0]

    current_skills = set([s.lower() for s in current_cluster["top_skills"]])

    for target in cluster_summaries:
        if target["cluster_id"] == current_cluster["cluster_id"]:
            continue
        
        target_skills = set([s.lower() for s in target["top_skills"]])
        overlap = current_skills.intersection(target_skills)
        bridge_skills = target_skills - current_skills

        similarity_pct = round(len(overlap) / max(1, len(target_skills)) * 100, 1)

        transitions.append({
            "target_cluster": target["label"],
            "target_lead_role": target["lead_role"],
            "skill_overlap_pct": similarity_pct,
            "shared_skills": [s.title() for s in overlap],
            "bridge_skills_needed": [s.title() for s in bridge_skills],
            "avg_salary_diff_usd": target["avg_salary_usd"] - current_cluster["avg_salary_usd"]
        })

    transitions.sort(key=lambda x: x["skill_overlap_pct"], reverse=True)
    return transitions
