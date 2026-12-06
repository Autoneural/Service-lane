import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { localStore } from '../services/localStore';
import {
  ApiError,
  customerApi,
  getCustomerToken,
  storefront,
  type CustomerAuthBundle,
  type ServerLeadRecord,
  type StorefrontConfig,
} from '../services/api';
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
  addToCart: (item: CartItem, options?: { silent?: boolean }) => void;
  addCartBundle: (items: CartItem[], summary?: string) => void;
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
  applyCustomerSession: (
    bundle: CustomerAuthBundle,
    notice?: { title: string; description?: string } | null,
  ) => void;
  updateUserProfile: (updates: Partial<Pick<CustomerProfile, 'name' | 'email' | 'mobile'>>) => void;
  logoutCustomer: () => void;

  toasts: ToastMessage[];
  addToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  config: StorefrontConfig | null;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const LEAD_STAGE_TO_STATUS: Record<string, BookingStatus> = {
  new: 'Request Submitted',
  contacted: 'Pending Review',
  quoted: 'Quote Ready',
  won: 'Confirmed',
  lost: 'Cancelled',
};

function toCustomCleaningRequest(lead: ServerLeadRecord): CustomCleaningRequest {
  const f = lead.formData;
  return {
    id: lead.id,
    referenceNumber: lead.referenceNumber,
    createdAt: lead.createdAt,
    status: LEAD_STAGE_TO_STATUS[lead.stage] ?? 'Request Submitted',
    data: {
      fullName: lead.name,
      mobile: lead.mobile,
      email: lead.email,
      city: lead.city,
      locality: String(f.locality ?? ''),
      pinCode: String(f.pinCode ?? ''),
      propertyAddress: String(f.propertyAddress ?? ''),
      propertyType: String(f.propertyType ?? ''),
      approxAreaSqFt: String(f.approxAreaSqFt ?? ''),
      floors: String(f.floors ?? '1'),
      bedrooms: String(f.bedrooms ?? ''),
      bathrooms: String(f.bathrooms ?? ''),
      balconies: String(f.balconies ?? ''),
      furnishingStatus: (f.furnishingStatus as CustomCleaningRequest['data']['furnishingStatus']) ?? 'Furnished',
      occupancyStatus: (f.occupancyStatus as CustomCleaningRequest['data']['occupancyStatus']) ?? 'Occupied',
      cleaningRequirements: Array.isArray(f.cleaningRequirements) ? (f.cleaningRequirements as string[]) : [],
      customDescription: String(f.customDescription ?? ''),
      preferredDate: String(f.preferredDate ?? ''),
      preferredTime: String(f.preferredTime ?? ''),
      urgency: (f.urgency as CustomCleaningRequest['data']['urgency']) ?? 'Flexible',
      photoCount: Number(f.photoCount ?? lead.mediaNames.length ?? 0),
      mediaNames: lead.mediaNames,
      previewThumbnails: [],
    },
  };
}

function toConstructionRequest(lead: ServerLeadRecord): ConstructionQuoteRequest {
  const f = lead.formData;
  return {
    id: lead.id,
    referenceNumber: lead.referenceNumber,
    createdAt: lead.createdAt,
    status: LEAD_STAGE_TO_STATUS[lead.stage] ?? 'Request Submitted',
    data: {
      fullName: lead.name,
      mobile: lead.mobile,
      email: lead.email,
      projectLocation: String(f.projectLocation ?? lead.city ?? ''),
      propertyType: String(f.propertyType ?? ''),
      projectType: String(f.projectType ?? ''),
      approxAreaSqFt: String(f.approxAreaSqFt ?? ''),
      currentCondition: String(f.currentCondition ?? ''),
      workDescription: String(f.workDescription ?? ''),
      budgetRange: String(f.budgetRange ?? ''),
      expectedStartDate: String(f.expectedStartDate ?? ''),
      expectedTimeline: String(f.expectedTimeline ?? ''),
      designDocNames: Array.isArray(f.designDocNames) ? (f.designDocNames as string[]) : [],
      photoCount: Number(f.photoCount ?? lead.mediaNames.length ?? 0),
      photoNames: lead.mediaNames,
      previewThumbnails: [],
    },
  };
}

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

    if (getCustomerToken()) {
      customerApi
        .me()
        .then((bundle) => {
          if (!active) return;
          setUser(bundle.customer);
          localStore.saveUserProfile(bundle.customer);
          setBookings(bundle.bookings);
          setSavedAddresses(bundle.addresses);
          setSavedServiceIds(bundle.savedServiceIds);
          setCustomCleaningRequests(
            bundle.quotes.filter((q) => q.type === 'custom_cleaning').map(toCustomCleaningRequest),
          );
          setConstructionRequests(
            bundle.quotes.filter((q) => q.type === 'construction_quote').map(toConstructionRequest),
          );
        })
        .catch((err) => {
          if (err instanceof ApiError && err.status === 401) {
            customerApi.logout();
            if (active) {
              setUser(null);
              localStore.saveUserProfile(null);
            }
          }
        });
    }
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
    (item: CartItem, options?: { silent?: boolean }) => {
      setCart((prev) => [...prev, item]);
      if (!options?.silent) {
        addToast('Added to booking cart', `${item.serviceName} (${item.preferredDate})`, 'success');
      }
    },
    [addToast],
  );

  const addCartBundle = useCallback(
    (items: CartItem[], summary?: string) => {
      if (items.length === 0) return;
      setCart((prev) => [...prev, ...items]);
      addToast(
        'Added selection to booking cart',
        summary ?? `${items.length} service${items.length === 1 ? '' : 's'} ready for checkout`,
        'success',
      );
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
      if (getCustomerToken()) {
        customerApi
          .updateMe({ addAddress: addr })
          .then((bundle) => {
            setSavedAddresses(bundle.addresses);
            addToast('Address saved', addr.label, 'success');
          })
          .catch((err) => {
            addToast('Could not save address', err instanceof Error ? err.message : undefined, 'error');
          });
        return;
      }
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
      if (getCustomerToken()) {
        customerApi
          .updateMe({ removeAddressId: id })
          .then((bundle) => {
            setSavedAddresses(bundle.addresses);
            addToast('Address removed', undefined, 'info');
          })
          .catch(() => undefined);
        return;
      }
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
      if (getCustomerToken() && booking?.referenceNumber.startsWith('SL-BK')) {
        if (status !== 'Cancelled') return;
        try {
          const res = await storefront.cancelBooking(booking.referenceNumber, booking.mobile);
          setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));
          addToast('Booking cancelled', `${booking.referenceNumber} has been cancelled.`, 'info');
        } catch (err) {
          addToast('Could not cancel booking', err instanceof Error ? err.message : undefined, 'error');
        }
        return;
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
        if (getCustomerToken()) {
          customerApi.updateMe({ savedServiceIds: next }).catch(() => undefined);
        }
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

  const applyCustomerSession = useCallback(
    (bundle: CustomerAuthBundle, notice?: { title: string; description?: string } | null) => {
      setUser(bundle.customer);
      localStore.saveUserProfile(bundle.customer);
      setBookings(bundle.bookings);
      setSavedAddresses(bundle.addresses);
      setSavedServiceIds(bundle.savedServiceIds);
      setCustomCleaningRequests(
        bundle.quotes.filter((q) => q.type === 'custom_cleaning').map(toCustomCleaningRequest),
      );
      setConstructionRequests(
        bundle.quotes.filter((q) => q.type === 'construction_quote').map(toConstructionRequest),
      );
      if (notice !== null) {
        addToast(
          notice?.title ?? `Welcome, ${bundle.customer.name}`,
          notice?.description ?? 'Signed in to your ServiceLane account.',
          'success',
        );
      }
    },
    [addToast],
  );

  const updateUserProfile = useCallback(
    (updates: Partial<Pick<CustomerProfile, 'name' | 'email' | 'mobile'>>) => {
      if (getCustomerToken()) {
        customerApi
          .updateMe({ name: updates.name, mobile: updates.mobile })
          .then((bundle) => {
            setUser(bundle.customer);
            localStore.saveUserProfile(bundle.customer);
            addToast('Profile updated', 'Your details have been saved.', 'success');
          })
          .catch((err) => {
            addToast('Could not update profile', err instanceof Error ? err.message : undefined, 'error');
          });
        return;
      }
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
    customerApi.logout();
    setUser(null);
    localStore.saveUserProfile(null);
    setBookings(localStore.getBookings());
    setSavedAddresses(localStore.getAddresses());
    setSavedServiceIds(localStore.getSavedServiceIds());
    setCustomCleaningRequests(localStore.getCustomCleaningRequests());
    setConstructionRequests(localStore.getConstructionRequests());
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
        addCartBundle,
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
        applyCustomerSession,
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
