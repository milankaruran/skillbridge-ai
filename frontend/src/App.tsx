import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { SkillAssessmentPage } from './pages/student/SkillAssessmentPage';
import { ProjectsPage } from './pages/student/ProjectsPage';
import { JobsPage } from './pages/student/JobsPage';
import { ResumeBuilderPage } from './pages/student/ResumeBuilderPage';
import { InterviewPrepPage } from './pages/student/InterviewPrepPage';
import { LearningHubPage } from './pages/student/LearningHubPage';
import { CareerProgressPage } from './pages/student/CareerProgressPage';
import { SkillSwapPage } from './pages/student/SkillSwapPage';
import { TeamFormationLabPage } from './pages/student/TeamFormationLabPage';
import { EmployerDashboard } from './pages/employer/EmployerDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { SupportCenterPage } from './pages/shared/SupportCenterPage';
import { CareerSuccessPage } from './pages/shared/CareerSuccessPage';
import { PublicCatalogPage } from './pages/shared/PublicCatalogPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/learning-catalog" element={<PublicCatalogPage mode="courses" />} />
            <Route path="/jobs-board" element={<PublicCatalogPage mode="jobs" />} />
            <Route path="/career-success" element={<CareerSuccessPage />} />

            {/* Student Routes (Admin can also inspect) */}
            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['student', 'admin']}><StudentDashboard /></ProtectedRoute>} />
            <Route path="/assessment" element={<ProtectedRoute allowedRoles={['student', 'admin']}><SkillAssessmentPage /></ProtectedRoute>} />
            <Route path="/projects" element={<ProtectedRoute allowedRoles={['student', 'admin']}><ProjectsPage /></ProtectedRoute>} />
            <Route path="/jobs" element={<ProtectedRoute allowedRoles={['student', 'admin']}><JobsPage /></ProtectedRoute>} />
            <Route path="/resume" element={<ProtectedRoute allowedRoles={['student', 'admin']}><ResumeBuilderPage /></ProtectedRoute>} />
            <Route path="/interview" element={<ProtectedRoute allowedRoles={['student', 'admin']}><InterviewPrepPage /></ProtectedRoute>} />
            <Route path="/learning" element={<ProtectedRoute allowedRoles={['student', 'admin']}><LearningHubPage /></ProtectedRoute>} />
            <Route path="/career-progress" element={<ProtectedRoute allowedRoles={['student', 'admin']}><CareerProgressPage /></ProtectedRoute>} />
            <Route path="/skill-swap" element={<ProtectedRoute allowedRoles={['student', 'admin']}><SkillSwapPage /></ProtectedRoute>} />
            <Route path="/team-lab" element={<ProtectedRoute allowedRoles={['student', 'admin']}><TeamFormationLabPage /></ProtectedRoute>} />

            {/* Employer Route */}
            <Route path="/employer" element={<ProtectedRoute allowedRoles={['employer', 'admin']}><EmployerDashboard /></ProtectedRoute>} />

            {/* Admin Route */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />

            {/* Shared Authenticated Support */}
            <Route path="/support" element={<ProtectedRoute><SupportCenterPage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
