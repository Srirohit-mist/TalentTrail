import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { UserProvider } from './context/UserContext';
import { AuthProvider } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';

// Pages
import DashboardPage from './pages/DashboardPage';
import JobExplorerPage from './pages/JobExplorerPage';
import OpportunityMapPage from './pages/OpportunityMapPage';
import ResumeAnalyzerPage from './pages/ResumeAnalyzerPage';
import AICoPilotPage from './pages/AICoPilotPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SkillIntelligencePage from './pages/SkillIntelligencePage';
import SkillGapPage from './pages/SkillGapPage';
import SkillDemandForecastPage from './pages/SkillDemandForecastPage';
import SkillNetworkPage from './pages/SkillNetworkPage';
import CareerRecommendationPage from './pages/CareerRecommendationPage';
import CareerSimulatorPage from './pages/CareerSimulatorPage';
import CareerComparisonPage from './pages/CareerComparisonPage';
import OpportunityRadarPage from './pages/OpportunityRadarPage';
import SalaryIntelligencePage from './pages/SalaryIntelligencePage';
import RoadmapPage from './pages/RoadmapPage';
import ProgressTrackerPage from './pages/ProgressTrackerPage';
import AdvancedAnalyticsPage from './pages/AdvancedAnalyticsPage';
import InsightsFeedPage from './pages/InsightsFeedPage';
import EthicsQualityPage from './pages/EthicsQualityPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <UserProvider>
          <BrowserRouter>
            <Routes>
              {/* Standalone Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Main App Layout */}
              <Route path="/" element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="jobs" element={<JobExplorerPage />} />
                <Route path="map" element={<OpportunityMapPage />} />
                <Route path="resume" element={<ResumeAnalyzerPage />} />
                <Route path="copilot" element={<AICoPilotPage />} />
                <Route path="skills" element={<SkillIntelligencePage />} />
                <Route path="skill-gap" element={<SkillGapPage />} />
                <Route path="forecast" element={<SkillDemandForecastPage />} />
                <Route path="network" element={<SkillNetworkPage />} />
                <Route path="recommendations" element={<CareerRecommendationPage />} />
                <Route path="simulator" element={<CareerSimulatorPage />} />
                <Route path="compare" element={<CareerComparisonPage />} />
                <Route path="radar" element={<OpportunityRadarPage />} />
                <Route path="salary" element={<SalaryIntelligencePage />} />
                <Route path="roadmap" element={<RoadmapPage />} />
                <Route path="tracker" element={<ProgressTrackerPage />} />
                <Route path="analytics" element={<AdvancedAnalyticsPage />} />
                <Route path="insights" element={<InsightsFeedPage />} />
                <Route path="ethics" element={<EthicsQualityPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </UserProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
