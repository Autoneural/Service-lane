import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO } from './MotionPrimitives';
import {
  MapPin,
  Search,
  ShoppingCart,
  Menu,
  X,
  User,
  CalendarCheck,
  Home,
  LayoutGrid,
  PackageSearch,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_URL } from '../data/media';
import { calculateCartTotals } from '../utils/marketplace';
import { LocationSelector } from './LocationSelector';
import { SearchBar } from './SearchBar';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'All Services', to: '/services' },
  { label: 'Cleaning', to: '/services/cleaning-pest' },
  { label: 'AC & Appliance', to: '/services/appliance-repair' },
  { label: 'Electrician', to: '/services/electrician' },
  { label: 'Plumbing', to: '/services/plumber' },
  { label: 'Carpentry', to: '/services/carpenter' },
  { label: 'Painting', to: '/services/painting-walls' },
  { label: 'Construction', to: '/services/construction-renovation' },
];

export const Header: React.FC = () => {
  const { cart, openCart, location, user } = useApp();
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const routerLocation = useLocation();

  const totals = calculateCartTotals(cart);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5EAE3]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-3">
          <Link
            to="/"
            className="flex items-center shrink-0 focus-visible:outline-2 rounded-lg"
            aria-label="ServiceLane Home"
          >
            <img
              src={BRAND_LOGO_URL}
              alt="ServiceLane — Your Home. Our Responsibility."
              className="h-10 lg:h-11 w-auto object-contain"
            />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-4 text-[13px] font-medium text-[#17231C]"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/' || item.to === '/services'}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#153F2D] font-semibold border-[#F5C542]'
                      : 'text-[#526258] border-transparent hover:text-[#153F2D] hover:border-[#E5EAE3]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsLocationOpen(true)}
              aria-label={`Change service location, currently ${location.locality}, ${location.city}`}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#E5EAE3] bg-[#F7F8F4] hover:border-[#153F2D]/40 text-xs font-medium text-[#17231C] transition-colors whitespace-nowrap max-w-[160px]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#153F2D] shrink-0" aria-hidden="true" />
              <span className="truncate">{location.locality}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen((prev) => !prev)}
              aria-label="Toggle service search"
              aria-expanded={isSearchOpen}
              className="p-2 rounded-xl text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <Link
              to="/track"
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium text-[#526258] hover:text-[#153F2D] hover:bg-[#F7F8F4] transition-colors whitespace-nowrap shrink-0"
            >
              <PackageSearch className="w-4 h-4" aria-hidden="true" />
              <span>Track Booking</span>
            </Link>

            <Link
              to="/my-bookings"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium text-[#526258] hover:text-[#153F2D] hover:bg-[#F7F8F4] transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>My Bookings</span>
            </Link>

            <Link
              to={user ? '/account' : '/login'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#153F2D] hover:bg-[#EAF2E9] transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span className="max-w-[96px] truncate">{user ? user.name.split(' ')[0] : 'Login / Sign Up'}</span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Cart ${totals.totalQuantity} — open booking cart`}
              className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#153F2D] text-white text-xs font-semibold hover:bg-[#245B40] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <motion.span
                key={totals.totalQuantity}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                data-testid="header-cart-count"
                className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-md bg-[#F5C542] text-[#17231C] text-[11px] font-bold tabular-nums"
              >
                {totals.totalQuantity}
              </motion.span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="xl:hidden p-2 rounded-xl text-[#17231C] hover:bg-[#F7F8F4] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isSearchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="overflow-hidden border-t border-[#E5EAE3] bg-[#F7F8F4]"
            >
              <div className="px-4 sm:px-6 py-3">
                <div className="max-w-3xl mx-auto">
                  <SearchBar autoFocus onSelectResult={() => setIsSearchOpen(false)} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 right-0 w-full max-w-xs bg-white shadow-2xl flex flex-col"
            >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5EAE3]">
              <img src={BRAND_LOGO_URL} alt="ServiceLane" className="h-9 w-auto" />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[#526258] hover:bg-[#F7F8F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-[#E5EAE3] bg-[#F7F8F4]">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsLocationOpen(true);
                }}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#E5EAE3] text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-[#153F2D] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#17231C] truncate">
                      {location.locality}, {location.city}
                    </p>
                    <p className="text-[11px] text-[#526258] tabular-nums">PIN {location.pinCode}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#153F2D]">Change</span>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/' || item.to === '/services'}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#EAF2E9] text-[#153F2D] font-semibold'
                        : 'text-[#17231C] hover:bg-[#F7F8F4]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <hr className="my-3 border-[#E5EAE3]" />

              <Link
                to="/custom-cleaning"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#153F2D] bg-[#F5C542]/25 hover:bg-[#F5C542]/40 transition-colors"
              >
                Custom Cleaning Quote
              </Link>
              <Link
                to="/request-quote"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#17231C] hover:bg-[#F7F8F4]"
              >
                Request Project Quote
              </Link>
              <Link
                key="track"
                to="/track"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#17231C] hover:bg-[#F7F8F4]"
              >
                Track Booking
              </Link>

              <Link
                key="bookings"
                to="/my-bookings"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#17231C] hover:bg-[#F7F8F4]"
              >
                My Bookings
              </Link>
              <Link
                to={user ? '/account' : '/login'}
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#17231C] hover:bg-[#F7F8F4]"
              >
                {user ? `Account (${user.name})` : 'Login / Sign Up'}
              </Link>
              <Link
                to="/about"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#526258] hover:bg-[#F7F8F4]"
              >
                About ServiceLane
              </Link>
              <Link
                to="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#526258] hover:bg-[#F7F8F4]"
              >
                Contact Support
              </Link>
            </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Compact Mobile Bottom Quick Navigation (keeps total sticky height <= 15% of 844px viewport) */}
      <nav
        aria-label="Mobile quick actions"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E5EAE3] h-14 px-2 grid grid-cols-4 items-center"
      >
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            routerLocation.pathname === '/' ? 'text-[#153F2D] font-semibold' : 'text-[#526258]'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </Link>
        <Link
          to="/services"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            routerLocation.pathname.startsWith('/services') ? 'text-[#153F2D] font-semibold' : 'text-[#526258]'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>Services</span>
        </Link>
        <Link
          to="/custom-cleaning"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            routerLocation.pathname === '/custom-cleaning' ? 'text-[#153F2D] font-semibold' : 'text-[#526258]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Quote</span>
        </Link>
        <Link
          to="/cart"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            routerLocation.pathname === '/cart' ? 'text-[#153F2D] font-semibold' : 'text-[#526258]'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Cart ({totals.totalQuantity})</span>
        </Link>
      </nav>

      <LocationSelector isOpen={isLocationOpen} onClose={() => setIsLocationOpen(false)} />
    </>
  );
};
