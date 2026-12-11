import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, homeFor, useAuth } from './lib/auth';
import OwnerLayout from './components/OwnerLayout';
import { LoginPage, RegisterPage } from './pages/Auth';
import DashboardPage from './pages/Dashboard';
import RoomsPage from './pages/Rooms';
import TenantsPage from './pages/Tenants';
import PaymentsPage from './pages/Payments';
import TenantHomePage from './pages/TenantHome';
import MembersPage from './pages/Members';
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles.css';

function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}

function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to={homeFor(user)} replace /> : children;
}

function App() {
  return (
    <Routes>
      <Route path="/members" element={<MembersPage />} />
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/owner" element={<RequireRole role="owner"><OwnerLayout /></RequireRole>}>
        <Route index element={<DashboardPage />} />
        <Route path="rooms" element={<RoomsPage />} />
        <Route path="tenants" element={<TenantsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
      </Route>
      <Route path="/tenant" element={<RequireRole role="tenant"><TenantHomePage /></RequireRole>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
