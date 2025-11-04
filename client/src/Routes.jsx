import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route, Navigate } from "react-router-dom";
import ScrollToTop from "components/ScrollToTop";
import ErrorBoundary from "components/ErrorBoundary";
// Add your imports here
import Landing from "pages/landing";
import SignUp from "pages/signup";
import SignIn from "pages/signin";
import AIQAInterface from "pages/ai-q-a-interface";
import AnalyticsDashboard from "pages/analytics-dashboard";
import ModelBuildingStudio from "pages/model-building-studio";
import DataCleaningInterface from "pages/data-cleaning-interface";
import ReportGenerator from "pages/report-generator";
import NotFound from "pages/NotFound";
import ViewData from "pages/data-cleaning-interface/ViewData";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/signin" replace />;
};

const Routes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <ScrollToTop />
      <RouterRoutes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/signin" element={<SignIn />} />
        
        {/* Protected Routes */}
        <Route path="/ai-q-a-interface" element={<ProtectedRoute><AIQAInterface /></ProtectedRoute>} />
        <Route path="/analytics-dashboard" element={<ProtectedRoute><AnalyticsDashboard /></ProtectedRoute>} />
        <Route path="/model-building-studio" element={<ProtectedRoute><ModelBuildingStudio /></ProtectedRoute>} />
        <Route path="/data-cleaning-interface" element={<ProtectedRoute><DataCleaningInterface /></ProtectedRoute>} />
        <Route path="/data-cleaning-interface/view-data/:fileId" element={<ProtectedRoute><ViewData /></ProtectedRoute>} />
        <Route path="/report-generator" element={<ProtectedRoute><ReportGenerator /></ProtectedRoute>} />
        
        <Route path="*" element={<NotFound />} />
      </RouterRoutes>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default Routes;