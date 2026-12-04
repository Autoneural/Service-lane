import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { localStore } from '../services/localStore';
import { storefront, type StorefrontConfig } from '../services/api';
import {
  BookingRecord,
  BookingStatus,
  CartItem,
  ConstructionQuoteRequest,
  CustomCleaningRequest,
  CustomerProfile,
  LocationSelection,
  SavedAddress,
  ToastMessage,
} from '../types';

interface AppContextValue {
  cart: CartItem[];
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (cartItemId: string) => void;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;

  location: LocationSelection;
  setLocation: (loc: LocationSelection) => void;
  savedAddresses: SavedAddress[];
  addSavedAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  removeSavedAddress: (id: string) => void;

  bookings: BookingRecord[];
  submitBooking: (booking: BookingRecord, notice?: { title: string; description?: string; variant?: ToastMessage['variant'] }) => void;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void>;

  customCleaningRequests: CustomCleaningRequest[];
  submitCustomCleaningRequest: (req: CustomCleaningRequest) => void;

  constructionRequests: ConstructionQuoteRequest[];
  submitConstructionRequest: (req: ConstructionQuoteRequest) => void;

  savedServiceIds: string[];
  toggleSavedService: (serviceId: string, serviceName?: string) => void;

  user: CustomerProfile | null;
  loginCustomer: (profile: Omit<CustomerProfile, 'id'>) => void;
  updateUserProfile: (updates: Partial<Pick<CustomerProfile, 'name' | 'email' | 'mobile'>>) => void;
  logoutCustomer: () => void;

  toasts: ToastMessage[];
  addToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  config: StorefrontConfig | null;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => localStore.getCart());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [location, setLocationState] = useState<LocationSelection>(() => localStore.getLocation());
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() => localStore.getAddresses());
  const [bookings, setBookings] = useState<BookingRecord[]>(() => localStore.getBookings());
  const [customCleaningRequests, setCustomCleaningRequests] = useState<CustomCleaningRequest[]>(() =>
    localStore.getCustomCleaningRequests(),
  );
  const [constructionRequests, setConstructionRequests] = useState<ConstructionQuoteRequest[]>(() =>
    localStore.getConstructionRequests(),
  );
  const [savedServiceIds, setSavedServiceIds] = useState<string[]>(() => localStore.getSavedServiceIds());
  const [user, setUser] = useState<CustomerProfile | null>(() => localStore.getUserProfile());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [config, setConfig] = useState<StorefrontConfig | null>(null);

  useEffect(() => {
    localStore.saveCart(cart);
  }, [cart]);

  useEffect(() => {
    let active = true;
    storefront
      .config()
      .then((next) => {
        if (active) setConfig(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => [...prev, item]);
      addToast('Added to booking cart', `${item.serviceName} (${item.preferredDate})`, 'success');
    },
    [addToast],
  );

  const removeFromCart = useCallback(
    (cartItemId: string) => {
      setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
      addToast('Removed from cart', undefined, 'info');
    },
    [addToast],
  );

  const updateCartQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (quantity < 1) return;
    setCart((prev) =>
      prev.map((item) => (item.cartItemId === cartItemId ? { ...item, quantity } : item)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const setLocation = useCallback(
    (loc: LocationSelection) => {
      setLocationState(loc);
      localStore.saveLocation(loc);
      addToast('Service location updated', `${loc.locality}, ${loc.city} (${loc.pinCode})`, 'info');
    },
    [addToast],
  );

  const addSavedAddress = useCallback(
    (addr: Omit<SavedAddress, 'id'>) => {
      const created: SavedAddress = { ...addr, id: `addr-${Date.now()}` };
      setSavedAddresses((prev) => {
        const next = [created, ...prev];
        localStore.saveAddresses(next);
        return next;
      });
      addToast('Address saved', created.label, 'success');
    },
    [addToast],
  );

  const removeSavedAddress = useCallback(
    (id: string) => {
      setSavedAddresses((prev) => {
        const next = prev.filter((a) => a.id !== id);
        localStore.saveAddresses(next);
        return next;
      });
      addToast('Address removed', undefined, 'info');
    },
    [addToast],
  );

  const submitBooking = useCallback(
    (booking: BookingRecord, notice?: { title: string; description?: string; variant?: ToastMessage['variant'] }) => {
      const next = localStore.createBooking(booking);
      setBookings(next);
      setCart([]);
      addToast(
        notice?.title ?? 'Booking submitted',
        notice?.description ?? `Reference: ${booking.referenceNumber}`,
        notice?.variant ?? 'success',
      );
    },
    [addToast],
  );

  const updateBookingStatus = useCallback(
    async (bookingId: string, status: BookingStatus) => {
      const booking = bookings.find((b) => b.id === bookingId);
      if (status === 'Cancelled' && booking?.referenceNumber.startsWith('SL-BK')) {
        try {
          await storefront.cancelBooking(booking.referenceNumber, booking.mobile);
        } catch (err) {
          addToast('Could not cancel booking', err instanceof Error ? err.message : undefined, 'error');
          return;
        }
      }
      const next = localStore.updateBookingStatus(bookingId, status);
      setBookings(next);
      addToast('Booking updated', `Status changed to ${status}`, 'info');
    },
    [bookings, addToast],
  );

  const submitCustomCleaningRequest = useCallback(
    (req: CustomCleaningRequest) => {
      const next = localStore.createCustomCleaningRequest(req);
      setCustomCleaningRequests(next);
      addToast('Custom cleaning request submitted', `Reference: ${req.referenceNumber}`, 'success');
    },
    [addToast],
  );

  const submitConstructionRequest = useCallback(
    (req: ConstructionQuoteRequest) => {
      const next = localStore.createConstructionRequest(req);
      setConstructionRequests(next);
      addToast('Project assessment requested', `Reference: ${req.referenceNumber}`, 'success');
    },
    [addToast],
  );

  const toggleSavedService = useCallback(
    (serviceId: string, serviceName?: string) => {
      setSavedServiceIds((prev) => {
        const exists = prev.includes(serviceId);
        const next = exists ? prev.filter((id) => id !== serviceId) : [serviceId, ...prev];
        localStore.saveSavedServiceIds(next);
        addToast(
          exists ? 'Removed from saved services' : 'Saved for later',
          serviceName,
          'info',
        );
        return next;
      });
    },
    [addToast],
  );

  const loginCustomer = useCallback(
    (profile: Omit<CustomerProfile, 'id'>) => {
      const nextUser: CustomerProfile = {
        ...profile,
        id: `usr-${Date.now()}`,
      };
      setUser(nextUser);
      localStore.saveUserProfile(nextUser);
      addToast(`Welcome, ${nextUser.name}`, 'Signed in to your ServiceLane account.', 'success');
    },
    [addToast],
  );

  const updateUserProfile = useCallback(
    (updates: Partial<Pick<CustomerProfile, 'name' | 'email' | 'mobile'>>) => {
      setUser((prev) => {
        const base: CustomerProfile = prev ?? {
          id: 'usr-guest',
          name: 'Guest Customer',
          email: '',
          mobile: '',
        };
        const updated = { ...base, ...updates };
        localStore.saveUserProfile(updated);
        return updated;
      });
      addToast('Profile updated', 'Your details have been saved.', 'success');
    },
    [addToast],
  );

  const logoutCustomer = useCallback(() => {
    setUser(null);
    localStore.saveUserProfile(null);
    addToast('Signed out', 'You have been signed out.', 'info');
  }, [addToast]);

  return (
    <AppContext.Provider
      value={{
        cart,
        isCartOpen,
        openCart,
        closeCart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        location,
        setLocation,
        savedAddresses,
        addSavedAddress,
        removeSavedAddress,
        bookings,
        submitBooking,
        updateBookingStatus,
        customCleaningRequests,
        submitCustomCleaningRequest,
        constructionRequests,
        submitConstructionRequest,
        savedServiceIds,
        toggleSavedService,
        user,
        loginCustomer,
        updateUserProfile,
        logoutCustomer,
        toasts,
        addToast,
        dismissToast,
        config,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
