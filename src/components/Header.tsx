import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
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
  { label: 'Services', to: '/services' },
  { label: 'Cleaning', to: '/services/cleaning-pest' },
  { label: 'AC & Repairs', to: '/services/appliance-repair' },
  { label: 'Painting', to: '/services/painting-walls' },
  { label: 'Renovation', to: '/services/construction-renovation' },
];

export const Header: React.FC = () => {
  const { cart, openCart, location, user } = useApp();
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const routerLocation = useLocation();

  const totals = calculateCartTotals(cart);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileMenuOpen]);

  const handleLogoClick = () => {
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F7F8F4]/90 backdrop-blur-md border-b border-[#17231C]/8">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          <Link
            to="/"
            onClick={handleLogoClick}
            className="flex items-center shrink-0 rounded-xl bg-white px-2.5 py-1.5 ring-1 ring-[#17231C]/7 hover:ring-[#153F2D]/25 hover:scale-[1.01] active:scale-[0.98] transition-all"
            aria-label="ServiceLane Home"
          >
            <img
              src={BRAND_LOGO_URL}
              alt="ServiceLane — Your Home. Our Responsibility."
              className="h-8 lg:h-9 w-auto object-contain"
              decoding="async"
            />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-1 rounded-full bg-white/80 p-1 ring-1 ring-[#17231C]/7 text-[13.5px] font-medium"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/services'}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 px-4 py-1.5 rounded-full transition-colors ${
                    isActive
                      ? 'bg-[#153F2D] text-white font-semibold'
                      : 'text-[#526258] hover:text-[#17231C] hover:bg-[#F7F8F4]'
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
              className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-full border border-[#17231C]/10 bg-white hover:border-[#153F2D]/30 text-xs font-medium text-[#17231C] transition-colors whitespace-nowrap max-w-[175px]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#245B40] shrink-0" aria-hidden="true" />
              <MapPin className="w-3.5 h-3.5 text-[#153F2D] shrink-0" aria-hidden="true" />
              <span className="truncate">{location.locality}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen((prev) => !prev)}
              aria-label="Toggle service search"
              aria-expanded={isSearchOpen}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#17231C] hover:bg-white ring-1 ring-transparent hover:ring-[#17231C]/10 transition-all"
            >
              <Search className="w-4 h-4" />
            </button>

            <Link
              to="/track"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-[#526258] hover:text-[#153F2D] hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              <PackageSearch className="w-4 h-4" aria-hidden="true" />
              <span>Track</span>
            </Link>

            <Link
              to="/my-bookings"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-[#526258] hover:text-[#153F2D] hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Bookings</span>
            </Link>

            <Link
              to={user ? '/account' : '/login'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#153F2D] bg-[#EAF2E9]/80 hover:bg-[#EAF2E9] transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="max-w-[96px] truncate">{user ? user.name.split(' ')[0] : 'Sign In'}</span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Cart ${totals.totalQuantity} — open booking cart`}
              className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#153F2D] text-white text-xs font-semibold hover:bg-[#245B40] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span
                data-testid="header-cart-count"
                className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#F5C542] text-[#17231C] text-[11px] font-bold tabular-nums"
              >
                {totals.totalQuantity}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="xl:hidden p-2 rounded-full text-[#17231C] hover:bg-white transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isSearchOpen && (
          <div className="animate-sl-fade-up border-t border-[#17231C]/8 bg-white/95 px-4 sm:px-6 py-3">
            <div className="max-w-3xl mx-auto">
              <SearchBar autoFocus onSelectResult={() => setIsSearchOpen(false)} />
            </div>
          </div>
        )}
      </header>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
          <div
            className="animate-sl-backdrop fixed inset-0 bg-[#0D1E16]/45 backdrop-blur-[2px]"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="animate-sl-slide-left fixed inset-y-0 right-0 w-full max-w-xs bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5EAE3]">
              <Link
                to="/"
                onClick={handleLogoClick}
                aria-label="ServiceLane Home"
                className="inline-flex items-center rounded-lg p-1 -ml-1 hover:bg-[#F7F8F4] active:scale-[0.98] transition-all"
              >
                <img src={BRAND_LOGO_URL} alt="ServiceLane" className="h-8 w-auto" />
              </Link>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-full text-[#526258] hover:bg-[#F7F8F4]"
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
                  end={item.to === '/services'}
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
                to="/track"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#17231C] hover:bg-[#F7F8F4]"
              >
                Track Booking
              </Link>
              <Link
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
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile quick actions"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5EAE3] h-14 px-2 grid grid-cols-4 items-center"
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
