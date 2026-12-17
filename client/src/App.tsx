import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence } from 'framer-motion';
import { AuroraBackground } from '@/components/effects/AuroraBackground';
import { MouseEffects, PageTransition } from '@/components/effects/MouseEffects';
import { CommandPalette } from '@/components/effects/CommandPalette';
import { TrailEntry } from '@/components/effects/TrailEntry';
import { AppShell } from '@/components/layout/AppShell';
import { useAppStore } from '@/store/useAppStore';
import { queryClient } from '@/lib/queryClient';
import { resolvePostAuthRoute, saveLastRoute } from '@/lib/session';

const LandingPage = lazy(() => import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const CareerDNAPage = lazy(() => import('@/pages/CareerDNAPage').then((m) => ({ default: m.CareerDNAPage })));
const CareersPage = lazy(() => import('@/pages/CareersPage').then((m) => ({ default: m.CareersPage })));
const CareerComparePage = lazy(() => import('@/pages/CareerComparePage').then((m) => ({ default: m.CareerComparePage })));
const OfferToolsPage = lazy(() => import('@/pages/OfferToolsPage').then((m) => ({ default: m.OfferToolsPage })));
const SkillGapPage = lazy(() => import('@/pages/SkillGapPage').then((m) => ({ default: m.SkillGapPage })));
const RoadmapsPage = lazy(() => import('@/pages/RoadmapsPage').then((m) => ({ default: m.RoadmapsPage })));
const AssistantPage = lazy(() => import('@/pages/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const ResumeLabPage = lazy(() => import('@/pages/ResumeLabPage').then((m) => ({ default: m.ResumeLabPage })));
const ProjectRecommenderPage = lazy(() => import('@/pages/ProjectRecommenderPage').then((m) => ({ default: m.ProjectRecommenderPage })));
const InterviewPrepPage = lazy(() => import('@/pages/InterviewPrepPage').then((m) => ({ default: m.InterviewPrepPage })));
const OpportunitiesPage = lazy(() => import('@/pages/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage })));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const InsightsPage = lazy(() => import('@/pages/InsightsPage').then((m) => ({ default: m.InsightsPage })));
const AdminPage = lazy(() => import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const CareerGalaxyPage = lazy(() => import('@/pages/CareerGalaxyPage').then((m) => ({ default: m.CareerGalaxyPage })));
const CareerTwinPage = lazy(() => import('@/pages/CareerTwinPage').then((m) => ({ default: m.CareerTwinPage })));
const MissionsBadgesPage = lazy(() => import('@/pages/MissionsBadgesPage').then((m) => ({ default: m.MissionsBadgesPage })));
const CommunityPage = lazy(() => import('@/pages/CommunityPage').then((m) => ({ default: m.CommunityPage })));

/**
 * Keeps the app session-aware:
 *  - remembers the last real page per account so returning users resume there
 *  - sends fresh / incomplete accounts straight to onboarding
 *  - never leaves a signed-in account on the marketing or login page
 */
function SessionRestorer() {
  const { user, token, authLoading } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token || !user) return;
    saveLastRoute(user._id, `${location.pathname}${location.search}`);
  }, [location.pathname, location.search, token, user]);

  useEffect(() => {
    if (authLoading || !token || !user) return;
    if (!user.profileCompleted && user.role !== 'admin') {
      if (location.pathname !== '/onboarding') navigate('/onboarding', { replace: true });
      return;
    }
    if (location.pathname === '/' || location.pathname === '/auth') {
      navigate(resolvePostAuthRoute(user), { replace: true });
    }
  }, [authLoading, token, user, location.pathname, navigate]);

  return null;
}

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#FF5EA8] border-t-[#FFCB3D]" />
    </div>
  );
}

function Protected({ children, adminOnly = false, bare = false }: { children: React.ReactNode; adminOnly?: boolean; bare?: boolean }) {
  const { user, token, authLoading } = useAppStore();
  if (authLoading) return <PageLoader />;
  if (!token || !user) return <Navigate to="/auth" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  // New accounts must finish profile setup before they can open app pages.
  if (!bare && !user.profileCompleted && user.role !== 'admin') return <Navigate to="/onboarding" replace />;
  if (bare) return <PageTransition>{children}</PageTransition>;
  return <AppShell><PageTransition>{children}</PageTransition></AppShell>;
}

function ShellOptional({ children }: { children: React.ReactNode }) {
  const { user, token } = useAppStore();
  if (token && user && !user.profileCompleted && user.role !== 'admin') return <Navigate to="/onboarding" replace />;
  return <AppShell><PageTransition>{children}</PageTransition></AppShell>;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<PageLoader />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/onboarding" element={<Protected bare><OnboardingPage /></Protected>} />

          <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/missions" element={<Protected><MissionsBadgesPage /></Protected>} />
          <Route path="/galaxy" element={<ShellOptional><CareerGalaxyPage /></ShellOptional>} />
          <Route path="/career-twin" element={<Protected><CareerTwinPage /></Protected>} />
          <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
          <Route path="/career-dna" element={<Protected><CareerDNAPage /></Protected>} />
          <Route path="/careers" element={<ShellOptional><CareersPage /></ShellOptional>} />
          <Route path="/compare" element={<ShellOptional><CareerComparePage /></ShellOptional>} />
          <Route path="/tools" element={<Protected><OfferToolsPage /></Protected>} />
          <Route path="/salary-explorer" element={<Protected><OfferToolsPage /></Protected>} />
          <Route path="/community" element={<ShellOptional><CommunityPage /></ShellOptional>} />
          <Route path="/skill-gap" element={<ShellOptional><SkillGapPage /></ShellOptional>} />
          <Route path="/roadmaps" element={<ShellOptional><RoadmapsPage /></ShellOptional>} />
          <Route path="/insights" element={<ShellOptional><InsightsPage /></ShellOptional>} />
          <Route path="/assistant" element={<Protected><AssistantPage /></Protected>} />
          <Route path="/resume-lab" element={<Protected><ResumeLabPage /></Protected>} />
          <Route path="/projects" element={<ShellOptional><ProjectRecommenderPage /></ShellOptional>} />
          <Route path="/interviews" element={<Protected><InterviewPrepPage /></Protected>} />
          <Route path="/opportunities" element={<ShellOptional><OpportunitiesPage /></ShellOptional>} />
          <Route path="/analytics" element={<Protected><AnalyticsPage /></Protected>} />
          <Route path="/admin" element={<Protected adminOnly><AdminPage /></Protected>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

export function App() {
  const fetchMe = useAppStore((s) => s.fetchMe);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <SessionRestorer />
        <AuroraBackground />
        <MouseEffects />
        <CommandPalette />
        <AnimatedRoutes />
        <TrailEntry />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
