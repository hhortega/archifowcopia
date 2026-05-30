import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route } from "react-router-dom";
import ScrollToTop from "components/ScrollToTop";
import ErrorBoundary from "components/ErrorBoundary";
import NotFound from "pages/NotFound";
import ComprehensiveProjectDetailManagement from './pages/comprehensive-project-detail-management';
import ProjectManagementDashboard from './pages/project-management-dashboard';
import ProjectCreationAndSetup from './pages/project-creation-and-setup';
import GeneralReportsDashboard from './pages/general-reports-dashboard';
import AuthenticationLogin from './pages/authentication-login';
import OportunidadesPage from './pages/oportunidades';
import GestionCatalogos from './pages/gestion-catalogos';
import ProtectedRoute from './components/ProtectedRoute';

const Routes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ScrollToTop />
        <RouterRoutes>
          {/* Public routes */}
          <Route path="/authentication-login" element={<AuthenticationLogin />} />

          {/* Protected routes */}
          <Route path="/" element={<ProtectedRoute><ProjectManagementDashboard /></ProtectedRoute>} />
          <Route path="/comprehensive-project-detail-management" element={<ProtectedRoute><ComprehensiveProjectDetailManagement /></ProtectedRoute>} />
          <Route path="/comprehensive-project-detail-management/:projectId" element={<ProtectedRoute><ComprehensiveProjectDetailManagement /></ProtectedRoute>} />
          <Route path="/project-management-dashboard" element={<ProtectedRoute><ProjectManagementDashboard /></ProtectedRoute>} />
          <Route path="/project-creation-and-setup" element={<ProtectedRoute><ProjectCreationAndSetup /></ProtectedRoute>} />
          <Route path="/general-reports-dashboard" element={<ProtectedRoute><GeneralReportsDashboard /></ProtectedRoute>} />
          <Route path="/reportes" element={<ProtectedRoute><GeneralReportsDashboard /></ProtectedRoute>} />
          <Route path="/oportunidades" element={<ProtectedRoute><OportunidadesPage /></ProtectedRoute>} />
          <Route path="/gestion-catalogos" element={<ProtectedRoute><GestionCatalogos /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </RouterRoutes>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default Routes;
