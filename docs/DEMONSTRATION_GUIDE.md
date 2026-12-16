# TalentTrail — Comprehensive Demonstration & Verification Guide

This guide provides step-by-step instructions for demonstrating and verifying the **TalentTrail** platform.

---

## ⚡ Quick Start (Windows)

1. **Activate Virtual Environment** (if using one):
   ```powershell
   python -m venv .venv
   .venv\Scripts\activate
   ```
2. **Install Dependencies**:
   ```powershell
   pip install -r requirements.txt
   ```
3. **Execute Automated Test Suite**:
   ```powershell
   python -m pytest -v
   ```
4. **Launch the Interactive Streamlit Web Application**:
   ```powershell
   streamlit run app.py
   ```

---

## 🧭 Page-by-Page Feature Verification Tour

### 1. Home Dashboard (`app.py`)
- **Action**: Open the web application at `http://localhost:8501`.
- **What to verify**:
  - Top KPI cards display total job postings (1,200+), unique roles, companies, tracked skills, and salary coverage.
  - Notice the clear label: *"Synthetic Demonstration Dataset (Not live real-time market data)"*.
  - Explore the Data Hygiene Audit card showing composite health score (80+ / 100), completeness, uniqueness, and validity.
  - Review Top Job Roles and Most Demanded Skills interactive bar charts.

### 2. Job Market Intelligence (`pages/1_Job_Market.py`)
- **Action**: Navigate to `1_Job_Market` in the sidebar.
- **What to verify**:
  - Use the top filter expander to select a role (e.g. *Machine Learning Engineer*) or location (e.g. *San Francisco, CA*).
  - Observe salary histogram with box marginal plots and experience distribution.
  - Check the work mode breakdown donut chart (Remote, Hybrid, On-site).
  - Test the **"Download Filtered Market Records (CSV)"** button.

### 3. Resume and Skill Analyzer (`pages/2_Resume_Analyzer.py`)
- **Action**: Navigate to `2_Resume_Analyzer`.
- **What to verify**:
  - Review the explicit Privacy & Consent check.
  - Click **"Browse files"** and select `data/sample_resume.pdf` (or `data/sample_resume.txt`).
  - Click **"Analyze Resume Document"**.
  - Review the extracted skills table with verbatim line evidence from the resume.
  - Use the editable skills text area or add a new skill (e.g. *Kubernetes*) to see candidate agency in action.
  - Check the radial **Role Fit Gauge** benchmarking skills against the selected role.

### 4. Intelligent Career Recommendations (`pages/3_Career_Recommendations.py`)
- **Action**: Navigate to `3_Career_Recommendations`.
- **What to verify**:
  - The engine uses TF-IDF vectorization and cosine similarity to rank matching postings.
  - Review recommendation cards displaying Composite Fit Score, Matching Skills, Missing Skills to learn, and salary.
  - Click the **"⭐ Save Job"** button on any posting to verify persistent storage in SQLite.
  - Expand the *Benchmark Evaluation* box to inspect Precision@5, Recall@5, and MAP metrics.

### 5. Salary Prediction Engine (`pages/4_Salary_Prediction.py`)
- **Action**: Navigate to `4_Salary_Prediction`.
- **What to verify**:
  - Review the model evaluation comparison table (Multiple Linear, Ridge, Lasso, Decision Tree, Random Forest vs Baseline).
  - Select role, experience (e.g. 4.5 years), location, and industry.
  - Click **"Calculate Salary Estimate & Uncertainty Range"**.
  - Observe the point prediction alongside the 90% confidence prediction interval ($[\text{Lower}, \text{Upper}]$).
  - Read the explainability decision drivers and similar historical records.

### 6. Future Skill Demand Predictor (`pages/5_Skill_Demand.py`)
- **Action**: Navigate to `5_Skill_Demand`.
- **What to verify**:
  - Check the *High-Momentum Skill Growth Leaderboard*.
  - Select a skill (e.g. *Python*, *AWS*, or *PyTorch*).
  - Observe the historical monthly trajectory curve (solid blue) seamlessly connecting to the forward linear trend forecast (dashed pink).
  - Inspect the backtested validation MAE and RMSE error indicators.

### 7. Skill Gap Analysis (`pages/6_Skill_Gap.py`)
- **Action**: Navigate to `6_Skill_Gap`.
- **What to verify**:
  - Select a target role (e.g. *Data Scientist*).
  - Observe possessed skills vs missing core requirements (> 45% of postings).
  - Check optional/elective skills (15-45%) and the prioritized learning sequence.

### 8. Career Future Simulator (`pages/7_Career_Simulator.py`) — Signature Feature
- **Action**: Navigate to `7_Career_Simulator`.
- **What to verify**:
  - Notice the baseline profile is displayed and remains unedited.
  - Select hypothetical skills (e.g. *Docker*, *PyTorch*, *AWS*).
  - Adjust qualification threshold and click **"Run Career Market Simulation"**.
  - Compare Original Matches vs Simulated Matches and Market Coverage Gain.
  - View the before-and-after bar chart and isolated skill impact attribution.
  - Scroll down to verify the simulation was persisted into the SQLite simulation history table!

### 9. Hidden Skill Combination Detector (`pages/8_Skill_Combinations.py`)
- **Action**: Navigate to `8_Skill_Combinations`.
- **What to verify**:
  - View the interactive $N \times N$ Skill Co-occurrence Heatmap.
  - Inspect the Association Rule Mining table with Support, Confidence, and Lift metrics.
  - Select a skill pair to compare median compensation across Neither, Skill A only, Skill B only, and Both.
  - Read the correlation vs causation alert.

### 10. Missed Opportunity Radar (`pages/9_Opportunity_Radar.py`)
- **Action**: Navigate to `9_Opportunity_Radar`.
- **What to verify**:
  - Select your preferred role (e.g. *Data Scientist*).
  - Observe how the engine uncovers overlooked alternative categories (e.g. *Machine Learning Engineer*, *Data Analyst*) where your skills have high overlap.
  - Read the "Why Uncovered" explanation card.

### 11. Career Neighbourhood Explorer (`pages/10_Career_Explorer.py`)
- **Action**: Navigate to `10_Career_Explorer`.
- **What to verify**:
  - Adjust cluster count $k$ and switch between K-Means and Hierarchical Clustering.
  - Toggle between PCA 2D and t-SNE 2D projections.
  - Review Silhouette Score and Davies-Bouldin Index.
  - Inspect cluster summaries and recommended career transition bridges.

### 12. Learning ROI Calculator (`pages/11_Learning_ROI.py`)
- **Action**: Navigate to `11_Learning_ROI`.
- **What to verify**:
  - Enter hypothetical skills and estimated study hours (e.g. 80 hours).
  - Review the marginal efficiency metric (jobs unlocked per 10 hours).
  - Read the transparent disclaimer emphasizing that education expands opportunities without financial guarantees.

### 13. Job Description Anomaly Detector (`pages/12_Job_Quality.py`)
- **Action**: Navigate to `12_Job_Quality`.
- **What to verify**:
  - Observe dual-tier detection (Rule-based heuristics + Isolation Forest anomaly scoring).
  - Inspect the scatter plot of description length vs experience with red review flags.
  - Filter by "Flagged for Review Only" to inspect specific reasons.

### 14. Advanced Analytics Dashboard (`pages/13_Advanced_Analytics.py`)
- **Action**: Navigate to `13_Advanced_Analytics`.
- **What to verify**:
  - **Tab 1**: Interactive Career Skill Network Map connecting job roles to skills.
  - **Tab 2**: Multivariate Facet Grid showing Salary vs Experience across 6 roles.
  - **Tab 3**: Salary dispersion boxplots with outlier markers.
  - **Tab 4**: Pearson correlation matrix heatmap.
  - **Tab 5**: Interactive 3D PCA scatter plot.

### 15. Ethics, Privacy & Data Quality (`pages/14_Ethics_and_Data_Quality.py`)
- **Action**: Navigate to `14_Ethics_and_Data_Quality`.
- **What to verify**:
  - Review the 8 Responsible Data Science Safeguards.
  - Inspect your stored profile information.
  - Test the **"Delete My Profile Permanently (GDPR)"** button to confirm complete data deletion.
  - Review the complete dataset missing value and outlier IQR table.
