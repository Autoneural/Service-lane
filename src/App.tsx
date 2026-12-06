import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { NotificationToast } from './components/NotificationToast';
import { ScrollToTop } from './components/ScrollToTop';
import { AppProvider } from './context/AppContext';
import { HomePage } from './pages/HomePage';

const AllServicesPage = lazy(() =>
  import('./pages/AllServicesPage').then((m) => ({ default: m.AllServicesPage })),
);
const CategoryPage = lazy(() =>
  import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })),
);
const ConstructionPage = lazy(() =>
  import('./pages/ConstructionPage').then((m) => ({ default: m.ConstructionPage })),
);
const CustomCleaningPage = lazy(() =>
  import('./pages/CustomCleaningPage').then((m) => ({ default: m.CustomCleaningPage })),
);
const RequestQuotePage = lazy(() =>
  import('./pages/RequestQuotePage').then((m) => ({ default: m.RequestQuotePage })),
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServiceDetailPage').then((m) => ({ default: m.ServiceDetailPage })),
);
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })),
);
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const AccountDashboardPage = lazy(() =>
  import('./pages/AccountDashboardPage').then((m) => ({ default: m.AccountDashboardPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const TrackPage = lazy(() => import('./pages/TrackPage').then((m) => ({ default: m.TrackPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));

const AdminPortal = lazy(() => import('./admin/AdminRouter'));

function RouteLoader() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center px-6">
      <div className="flex items-center gap-2.5 text-sm font-medium text-[#526258]">
        <span className="w-2 h-2 rounded-full bg-[#153F2D] animate-pulse" aria-hidden="true" />
        <span>Loading view...</span>
      </div>
    </div>
  );
}

function Storefront() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F4] text-[#17231C]">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<RouteLoader />}>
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
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ScrollToTop />
        <NotificationToast />
        <Routes>
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<RouteLoader />}>
                <AdminPortal />
              </Suspense>
            }
          />
          <Route path="*" element={<Storefront />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;