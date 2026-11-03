import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { mockApi } from '../services/mockApi';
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
  submitBooking: (booking: BookingRecord) => void;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;

  customCleaningRequests: CustomCleaningRequest[];
  submitCustomCleaningRequest: (req: CustomCleaningRequest) => void;

  constructionRequests: ConstructionQuoteRequest[];
  submitConstructionRequest: (req: ConstructionQuoteRequest) => void;

  savedServiceIds: string[];
  toggleSavedService: (serviceId: string, serviceName?: string) => void;

  user: CustomerProfile | null;
  loginDemoUser: (profile: Omit<CustomerProfile, 'id' | 'isDemoAuthenticated'>) => void;
  updateUserProfile: (updates: Partial<Pick<CustomerProfile, 'name' | 'email' | 'mobile'>>) => void;
  logoutDemoUser: () => void;

  toasts: ToastMessage[];
  addToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => mockApi.getCart());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [location, setLocationState] = useState<LocationSelection>(() => mockApi.getLocation());
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() => mockApi.getAddresses());
  const [bookings, setBookings] = useState<BookingRecord[]>(() => mockApi.getBookings());
  const [customCleaningRequests, setCustomCleaningRequests] = useState<CustomCleaningRequest[]>(() =>
    mockApi.getCustomCleaningRequests(),
  );
  const [constructionRequests, setConstructionRequests] = useState<ConstructionQuoteRequest[]>(() =>
    mockApi.getConstructionRequests(),
  );
  const [savedServiceIds, setSavedServiceIds] = useState<string[]>(() => mockApi.getSavedServiceIds());
  const [user, setUser] = useState<CustomerProfile | null>(() => mockApi.getUserProfile());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    mockApi.saveCart(cart);
  }, [cart]);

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
      mockApi.saveLocation(loc);
      addToast('Service location updated', `${loc.locality}, ${loc.city} (${loc.pinCode})`, 'info');
    },
    [addToast],
  );

  const addSavedAddress = useCallback(
    (addr: Omit<SavedAddress, 'id'>) => {
      const created: SavedAddress = { ...addr, id: `addr-${Date.now()}` };
      setSavedAddresses((prev) => {
        const next = [created, ...prev];
        mockApi.saveAddresses(next);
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
        mockApi.saveAddresses(next);
        return next;
      });
      addToast('Address removed', undefined, 'info');
    },
    [addToast],
  );

  const submitBooking = useCallback(
    (booking: BookingRecord) => {
      const next = mockApi.createBooking(booking);
      setBookings(next);
      setCart([]);
      addToast('Demo booking submitted', `Reference: ${booking.referenceNumber}`, 'success');
    },
    [addToast],
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus) => {
      const next = mockApi.updateBookingStatus(bookingId, status);
      setBookings(next);
      addToast('Booking status updated', `Status changed to ${status}`, 'info');
    },
    [addToast],
  );

  const submitCustomCleaningRequest = useCallback(
    (req: CustomCleaningRequest) => {
      const next = mockApi.createCustomCleaningRequest(req);
      setCustomCleaningRequests(next);
      addToast('Custom cleaning request submitted', `Reference: ${req.referenceNumber}`, 'success');
    },
    [addToast],
  );

  const submitConstructionRequest = useCallback(
    (req: ConstructionQuoteRequest) => {
      const next = mockApi.createConstructionRequest(req);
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
        mockApi.saveSavedServiceIds(next);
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

  const loginDemoUser = useCallback(
    (profile: Omit<CustomerProfile, 'id' | 'isDemoAuthenticated'>) => {
      const nextUser: CustomerProfile = {
        ...profile,
        id: `demo-user-${Date.now()}`,
        isDemoAuthenticated: true,
      };
      setUser(nextUser);
      mockApi.saveUserProfile(nextUser);
      addToast(`Welcome, ${nextUser.name}`, 'Signed in with demo local session.', 'success');
    },
    [addToast],
  );

  const updateUserProfile = useCallback(
    (updates: Partial<Pick<CustomerProfile, 'name' | 'email' | 'mobile'>>) => {
      setUser((prev) => {
        const base: CustomerProfile = prev ?? {
          id: 'demo-user-guest',
          name: 'Demo Customer',
          email: 'customer.demo@servicelane.example',
          mobile: '9876543210',
          isDemoAuthenticated: true,
        };
        const updated = { ...base, ...updates };
        mockApi.saveUserProfile(updated);
        return updated;
      });
      addToast('Profile updated', 'Changes saved locally for this demo.', 'success');
    },
    [addToast],
  );

  const logoutDemoUser = useCallback(() => {
    setUser(null);
    mockApi.saveUserProfile(null);
    addToast('Signed out', 'Your local demo session has ended.', 'info');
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
        loginDemoUser,
        updateUserProfile,
        logoutDemoUser,
        toasts,
        addToast,
        dismissToast,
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
