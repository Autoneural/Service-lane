import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider, useAdminAuth } from './auth';
import { AdminLayout } from './AdminLayout';
import { AdminLogin } from './AdminLogin';
import { PageLoader } from './components/ui';
import { AdminDashboardPage } from './pages/DashboardPage';
import { AdminOrdersPage } from './pages/OrdersPage';
import { AdminOrderDetailPage } from './pages/OrderDetailPage';
import { AdminLeadsPage } from './pages/LeadsPage';
import { AdminCustomersPage } from './pages/CustomersPage';
import { AdminPaymentsPage } from './pages/PaymentsPage';
import { AdminServicesPage } from './pages/ServicesPage';
import { AdminTeamPage } from './pages/TeamPage';
import { AdminSettingsPage } from './pages/SettingsPage';

function AdminGuard() {
  const { user, ready } = useAdminAuth();
  if (!ready) return <PageLoader label="Checking session..." />;
  if (!user) return <Navigate to="/admin/login" replace />;
  return <AdminLayout />;
}

export default function AdminRouter() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route element={<AdminGuard />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/:orderId" element={<AdminOrderDetailPage />} />
          <Route path="leads" element={<AdminLeadsPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="services" element={<AdminServicesPage />} />
          <Route path="team" element={<AdminTeamPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminAuthProvider>
  );
}
