import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { NotificationToast } from './components/NotificationToast';
import { ScrollToTop } from './components/ScrollToTop';
import { AppProvider } from './context/AppContext';
import { AboutPage } from './pages/AboutPage';
import { AccountDashboardPage } from './pages/AccountDashboardPage';
import { AllServicesPage } from './pages/AllServicesPage';
import { CartPage } from './pages/CartPage';
import { CategoryPage } from './pages/CategoryPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ConstructionPage } from './pages/ConstructionPage';
import { ContactPage } from './pages/ContactPage';
import { CustomCleaningPage } from './pages/CustomCleaningPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RequestQuotePage } from './pages/RequestQuotePage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { TrackPage } from './pages/TrackPage';
import { AdminAuthProvider, useAdminAuth } from './admin/auth';
import { AdminLayout } from './admin/AdminLayout';
import { AdminLogin } from './admin/AdminLogin';
import { PageLoader } from './admin/components/ui';
import { AdminDashboardPage } from './admin/pages/DashboardPage';
import { AdminOrdersPage } from './admin/pages/OrdersPage';
import { AdminOrderDetailPage } from './admin/pages/OrderDetailPage';
import { AdminLeadsPage } from './admin/pages/LeadsPage';
import { AdminCustomersPage } from './admin/pages/CustomersPage';
import { AdminPaymentsPage } from './admin/pages/PaymentsPage';
import { AdminServicesPage } from './admin/pages/ServicesPage';
import { AdminTeamPage } from './admin/pages/TeamPage';
import { AdminSettingsPage } from './admin/pages/SettingsPage';

function AdminGuard() {
  const { user, ready } = useAdminAuth();
  if (!ready) return <PageLoader label="Checking session…" />;
  if (!user) return <Navigate to="/admin/login" replace />;
  return <AdminLayout />;
}

function Storefront() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F4] text-[#17231C]">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<AllServicesPage />} />
          <Route path="/services/appliance-repair" element={<CategoryPage forcedSlug="appliance-repair" />} />
          <Route path="/services/cleaning-pest" element={<CategoryPage forcedSlug="cleaning-pest" />} />
          <Route path="/services/instant-help" element={<CategoryPage forcedSlug="instant-help" />} />
          <Route path="/services/electrician" element={<CategoryPage forcedSlug="electrician" />} />
          <Route path="/services/plumber" element={<CategoryPage forcedSlug="plumber" />} />
          <Route path="/services/carpenter" element={<CategoryPage forcedSlug="carpenter" />} />
          <Route path="/services/painting-walls" element={<CategoryPage forcedSlug="painting-walls" />} />
          <Route path="/services/construction-renovation" element={<ConstructionPage />} />
          <Route path="/construction" element={<Navigate to="/services/construction-renovation" replace />} />
          <Route path="/services/:categorySlug" element={<CategoryPage />} />
          <Route path="/category/:categorySlug" element={<CategoryPage />} />
          <Route path="/custom-cleaning" element={<CustomCleaningPage />} />
          <Route path="/request-quote" element={<RequestQuotePage />} />
          <Route path="/service/:serviceSlug" element={<ServiceDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/login" element={<LoginPage mode="login" />} />
          <Route path="/signup" element={<LoginPage mode="signup" />} />
          <Route path="/forgot-password" element={<LoginPage mode="forgot" />} />
          <Route path="/account" element={<AccountDashboardPage defaultTab="profile" />} />
          <Route path="/my-bookings" element={<AccountDashboardPage defaultTab="bookings" />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/track" element={<TrackPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
      <AppProvider>
        <ScrollToTop />
        <NotificationToast />
        <Routes>
          <Route
            path="/admin/login"
            element={
              <AdminAuthProvider>
                <AdminLogin />
              </AdminAuthProvider>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminAuthProvider>
                <AdminGuard />
              </AdminAuthProvider>
            }
          >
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
          <Route path="*" element={<Storefront />} />
        </Routes>
        </AppProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;