import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AgentsProvider } from './context/AgentsContext';
import { KnowledgeProvider } from './context/KnowledgeContext';
import { AdminDataProvider } from './context/AdminDataContext';
import { MarketingLayout, AuthLayout } from './components/marketing/MarketingLayout';
import { WorkspaceLayout } from './components/layout/WorkspaceLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { AdminRoute, ProtectedRoute } from './components/layout/RouteGuards';
import { HomePage } from './pages/HomePage';
import { PricingPage } from './pages/PricingPage';
import { DocsPage } from './pages/DocsPage';
import { LegalPage } from './pages/LegalPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { DashboardOverview } from './pages/DashboardOverview';
import { AgentsPage } from './pages/AgentsPage';
import { AgentBuilderPage } from './pages/AgentBuilderPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';
import { TelephonyPage } from './pages/TelephonyPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { CallLogsPage } from './pages/CallLogsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { BillingPage } from './pages/BillingPage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminUserDetailPage } from './pages/admin/AdminUserDetailPage';
import { AdminOrganizationsPage } from './pages/admin/AdminOrganizationsPage';
import { AdminAgentsPage } from './pages/admin/AdminAgentsPage';
import { AdminKnowledgeBasePage } from './pages/admin/AdminKnowledgeBasePage';
import { AdminCallsPage } from './pages/admin/AdminCallsPage';
import { AdminUsagePage } from './pages/admin/AdminUsagePage';
import { AdminSubscriptionsPage } from './pages/admin/AdminSubscriptionsPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminIntegrationsPage } from './pages/admin/AdminIntegrationsPage';
import { AdminLogsPage } from './pages/admin/AdminLogsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

/** Keeps anchor navigation and route changes predictable. */
const ScrollManager: React.FC = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  return null;
};

export const App: React.FC = () => (
  <AuthProvider>
    <AgentsProvider>
      <KnowledgeProvider>
        <AdminDataProvider>
          <ScrollManager />
          <Routes>
            {/* Public marketing */}
            <Route element={<MarketingLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/docs" element={<DocsPage />} />
              <Route path="/legal/:type" element={<LegalPage />} />
            </Route>

            {/* Authentication */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
            </Route>

            {/* Workspace console */}
            <Route element={<ProtectedRoute />}>
              <Route element={<WorkspaceLayout />}>
                <Route path="/dashboard" element={<DashboardOverview />} />
                <Route path="/agents" element={<AgentsPage />} />
                <Route path="/agents/new" element={<AgentBuilderPage />} />
                <Route path="/agents/:agentId/edit" element={<AgentBuilderPage />} />
                <Route path="/playground" element={<PlaygroundPage />} />
                <Route path="/knowledge" element={<KnowledgeBasePage />} />
                <Route path="/telephony" element={<TelephonyPage />} />
                <Route path="/campaigns" element={<CampaignsPage />} />
                <Route path="/call-logs" element={<CallLogsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/integrations" element={<IntegrationsPage />} />
                <Route path="/billing" element={<BillingPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              {/* Super admin portal */}
              <Route path="/admin" element={<AdminRoute />}>
                <Route element={<AdminLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="users/:userId" element={<AdminUserDetailPage />} />
                  <Route path="organizations" element={<AdminOrganizationsPage />} />
                  <Route path="agents" element={<AdminAgentsPage />} />
                  <Route path="knowledge-base" element={<AdminKnowledgeBasePage />} />
                  <Route path="calls" element={<AdminCallsPage />} />
                  <Route path="usage" element={<AdminUsagePage />} />
                  <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
                  <Route path="payments" element={<AdminPaymentsPage />} />
                  <Route path="integrations" element={<AdminIntegrationsPage />} />
                  <Route path="logs" element={<AdminLogsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AdminDataProvider>
      </KnowledgeProvider>
    </AgentsProvider>
  </AuthProvider>
);

export default App;
