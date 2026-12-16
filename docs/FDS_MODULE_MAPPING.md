# TalentTrail — Foundations of Data Science (FDS) Module Mapping

This document provides a detailed mapping between the **Ten Foundations of Data Science (FDS) Modules** and their concrete implementations in **TalentTrail**.

---

## 🏛️ Module 1: Basics of Data Science
- **Concepts**: ETL, Data Collections, Preprocessing Pipelines, Supervised/Unsupervised Learning Paradigms, Data Types & Formats.
- **Implementation in TalentTrail**:
  - `src/data_loader.py`: Flexible column ingestion, synonym dictionary mapping, standard schema enforcement.
  - `src/preprocessing.py`: Complete ETL pipeline (`preprocess_dataset`) handling normalization, deduplication, currency conversion to USD, date parsing, and type conversions.
  - `src/data_quality.py`: Automated audit evaluating completeness, validity, uniqueness, and composite health scores.
  - `app.py`: Dataset loading interface with audit log reporting.

---

## 🧰 Module 2: Toolboxes for Data Scientist
- **Concepts**: NumPy, Pandas, SciPy, Scikit-learn, Matplotlib, Seaborn, Grouping, Aggregation, Normalization, Filtering.
- **Implementation in TalentTrail**:
  - `src/exploratory_analysis.py`: Multi-column grouping, Pandas aggregation (`groupby`, `value_counts`, `agg`), NumPy vectorized math.
  - `pages/1_Job_Market.py`: Multi-parameter interactive subsetting and filtering.
  - `src/ui_components.py`: Unified visualization styling with Plotly and custom CSS.

---

## 📈 Module 3: Data Analysis and Analytics
- **Concepts**: Descriptive, Diagnostic, Predictive, Prescriptive Analysis; Mean, Median, Mode, Variance, Standard Deviation, Range, IQR; Pearson & Spearman Correlation.
- **Implementation in TalentTrail**:
  - `src/exploratory_analysis.py`: `compute_descriptive_stats` calculates mean, median, mode, variance, std dev, range, and IQR. `compute_correlations` calculates Pearson correlation matrices.
  - `src/demand_forecasting.py`: Predictive and diagnostic analysis of historical skill demand trends and momentum.
  - `pages/1_Job_Market.py` & `pages/5_Skill_Demand.py`: Interactive distribution histograms, boxplots, and time-series line curves.

---

## 🔬 Module 4: Dimensionality Reduction & Feature Engineering
- **Concepts**: Feature Extraction (TF-IDF, One-Hot, Scaling), Feature Selection, PCA, t-SNE, TruncatedSVD, LDA, Limitations of each technique.
- **Implementation in TalentTrail**:
  - `src/feature_engineering.py`:
    - `JobFeatureExtractor`: High-dimensional TF-IDF + scaled numerical feature construction.
    - `compute_pca_reduction`: Principal Component Analysis with explained variance ratios.
    - `compute_tsne_reduction`: Non-linear manifold projection with adaptive perplexity.
    - `compute_svd_reduction`: Latent Semantic Analysis via TruncatedSVD.
    - `compute_lda_reduction`: Supervised Linear Discriminant Analysis for role category separation.
    - Documented limitations for each method.
  - `pages/10_Career_Explorer.py` & `pages/13_Advanced_Analytics.py`: Interactive 2D/3D PCA & t-SNE scatter projections.

---

## 🤖 Module 5: Data Models
- **Concepts**: Multiple Linear Regression, Ridge Regression (L2), Lasso Regression (L1), Decision Trees, Random Forests, K-Means Clustering, Hierarchical Agglomerative Clustering, Isolation Forest Anomaly Detection.
- **Implementation in TalentTrail**:
  - `src/salary_prediction.py`: Trains and compares Multiple Linear, Ridge, Lasso, Decision Tree, and Random Forest regressors against a Dummy baseline.
  - `src/clustering.py`: K-Means and Hierarchical Clustering on multidimensional skill spaces.
  - `src/anomaly_detection.py`: Isolation Forest statistical anomaly scoring combined with rule-based heuristics.
  - `src/skill_combinations.py`: Market basket association rules (Support, Confidence, Lift).

---

## 📊 Module 6: Model Evaluation
- **Concepts**: Train/Test Splits, Cross-Validation, Regression Metrics (MAE, MSE, RMSE, R²), Classification Metrics (Accuracy, Precision, Recall, F1, Confusion Matrix), Clustering Metrics (Davies-Bouldin, Calinski-Harabasz, Silhouette), Chronological Backtesting.
- **Implementation in TalentTrail**:
  - `src/evaluation.py`: Centralized evaluation functions for regression, classification, and clustering.
  - `src/salary_prediction.py`: 80/20 train/test split + 5-fold cross-validation on MAE and R²; saves best model via Joblib.
  - `src/clustering.py`: Computes Silhouette, Davies-Bouldin Index, and Calinski-Harabasz scores.
  - `src/demand_forecasting.py`: Evaluates time-series trends using chronological train/test backtesting.
  - `database/database.py`: Logs model evaluation history in SQLite table `model_evaluation_history`.

---

## 🧭 Module 7: Recommendation Systems
- **Concepts**: TF-IDF Vectorization, Cosine Similarity, Content-Based Recommendation, Collaborative Filtering / Matrix Factorization concepts, Ranking Evaluation (Precision@K, Recall@K, MAP).
- **Implementation in TalentTrail**:
  - `src/recommendation.py`:
    - `CareerRecommender`: Indexes job postings into TF-IDF space and computes cosine similarity with user profiles.
    - Composite scoring: 50% skill coverage + 35% TF-IDF cosine similarity + 15% experience fit.
    - `evaluate_recommendation_ranking`: Precision@K, Recall@K, Mean Average Precision (MAP).
  - `pages/3_Career_Recommendations.py`: Interactive recommendation cards with match explanations and SQLite job saving.
  - `pages/9_Opportunity_Radar.py`: Surfaces overlooked roles matching skills despite title differences.

---

## 🎨 Module 8: Data Visualization
- **Concepts**: EDA, Bar Charts, Line Charts, Histograms, Boxplots, Scatter Plots, Heatmaps.
- **Implementation in TalentTrail**:
  - `pages/1_Job_Market.py`: Salary histograms with box marginals, experience distributions, location bars.
  - `pages/8_Skill_Combinations.py`: Skill co-occurrence heatmaps.
  - `pages/13_Advanced_Analytics.py`: Boxplots of salary across roles and experience bands.

---

## 🌌 Module 9: Advanced Visualization
- **Concepts**: Facet Grids, Interactive Dashboards, Network Graphs, 3D Projections, Responsive UX.
- **Implementation in TalentTrail**:
  - `src/ui_components.py`:
    - `create_network_graph`: Interactive Career Skill Network Map connecting job categories and competencies (inspired by The Professional Map).
    - `create_fit_gauge`: Radial circular gauges for Role Fit Scores.
  - `pages/13_Advanced_Analytics.py`:
    - Multivariate facet grid conditioning salary on experience across 6 role categories.
    - 3D PCA scatter plot with custom color mapping.

---

## ⚖️ Module 10: Ethics, Privacy and Data Science
- **Concepts**: Algorithmic Fairness, Bias Mitigation, User Consent, Privacy by Design, GDPR Right to Be Forgotten, Explainability, Cryptographic Hashing, Anti-Fraud Review Standards.
- **Implementation in TalentTrail**:
  - `pages/14_Ethics_and_Data_Quality.py`: Comprehensive 8-pillar responsible data science charter.
  - `pages/2_Resume_Analyzer.py`: Explicit consent check before in-memory document parsing; zero auto-storage of raw resume content.
  - `database/database.py`: Parameterized SQL queries preventing SQL injection; salted SHA-256 password hashing; `delete_user_account` for complete profile erasure.
  - `src/explainability.py`: Human-readable rationales for salary estimates and job recommendations.
  - `src/anomaly_detection.py`: Designates findings as "review flags", avoiding automated fraud accusations.
