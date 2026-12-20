import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { EndpointModal } from './components/EndpointModal.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { EndpointsPage } from './pages/EndpointsPage.jsx';
import { EndpointDetailPage } from './pages/EndpointDetailPage.jsx';
import { RequestsPage } from './pages/RequestsPage.jsx';
import { useSocket } from './hooks/useSocket.js';
import { api } from './services/api.js';

function AuthenticatedWorkspace() {
  const [liveStats, setLiveStats] = useState(null);
  const [latestRequest, setLatestRequest] = useState(null);
  const [updatedRequest, setUpdatedRequest] = useState(null);
  const [latestAttempt, setLatestAttempt] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [endpointRefresh, setEndpointRefresh] = useState(0);

  const { connected } = useSocket({
    onStatsUpdated: (data) => setLiveStats(data),
    onRequestCaptured: (req) => setLatestRequest(req),
    onRequestUpdated: (req) => setUpdatedRequest(req),
    onAttemptCreated: (payload) => setLatestAttempt(payload),
  });

  const handleQuickCreate = async (payload) => {
    await api.post('/endpoints', payload);
    setEndpointRefresh((n) => n + 1);
  };

  return (
    <>
      <Routes>
        <Route
          element={
            <AppLayout
              socketConnected={connected}
              onOpenCreateEndpoint={() => setCreateOpen(true)}
            />
          }
        >
          <Route
            index
            element={
              <DashboardPage
                liveStats={liveStats}
                latestRequest={latestRequest}
                updatedRequest={updatedRequest}
                onOpenCreateEndpoint={() => setCreateOpen(true)}
              />
            }
          />
          <Route path="endpoints" element={<EndpointsPage refreshTrigger={endpointRefresh} />} />
          <Route
            path="endpoints/:id"
            element={
              <EndpointDetailPage
                latestRequest={latestRequest}
                updatedRequest={updatedRequest}
              />
            }
          />
          <Route
            path="requests"
            element={
              <RequestsPage
                latestRequest={latestRequest}
                updatedRequest={updatedRequest}
                latestAttempt={latestAttempt}
              />
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <EndpointModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleQuickCreate}
      />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <AuthenticatedWorkspace />
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
