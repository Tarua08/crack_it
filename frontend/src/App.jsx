import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';

// Lazy-loaded page components
const Landing = lazy(() => import('@/pages/Landing'));
const Login = lazy(() => import('@/pages/Login'));
const Signup = lazy(() => import('@/pages/Signup'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Problems = lazy(() => import('@/pages/Problems'));
const ProblemSolve = lazy(() => import('@/pages/ProblemSolve'));
const CompanyPrep = lazy(() => import('@/pages/CompanyPrep'));
const CompanyDetail = lazy(() => import('@/pages/CompanyDetail'));
const StudyPlan = lazy(() => import('@/pages/StudyPlan'));
const AITutor = lazy(() => import('@/pages/AITutor'));
const MockInterview = lazy(() => import('@/pages/MockInterview'));
const Profile = lazy(() => import('@/pages/Profile'));
const Pricing = lazy(() => import('@/pages/Pricing'));

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-surface-50 dark:bg-surface-950">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-surface-200 dark:border-surface-700" />
          <div className="absolute inset-0 rounded-full border-4 border-primary-600 border-t-transparent animate-spin" />
        </div>
        <p className="text-sm text-surface-500 dark:text-surface-400 font-medium">
          Loading...
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/pricing" element={<Pricing />} />

        {/* Authenticated routes wrapped in MainLayout */}
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/problems" element={<Problems />} />
          <Route path="/problems/:id" element={<ProblemSolve />} />
          <Route path="/company-prep" element={<CompanyPrep />} />
          <Route path="/company-prep/:slug" element={<CompanyDetail />} />
          <Route path="/study-plan" element={<StudyPlan />} />
          <Route path="/ai-tutor" element={<AITutor />} />
          <Route path="/mock-interview" element={<MockInterview />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
