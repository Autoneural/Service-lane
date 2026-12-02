import { DEFAULT_SAVED_ADDRESSES } from '../data/demoData';
import {
  BookingRecord,
  BookingStatus,
  CartItem,
  ConstructionQuoteRequest,
  CustomCleaningRequest,
  CustomerProfile,
  LocationSelection,
  SavedAddress,
} from '../types';

/** Local persistence for session state: cart, location, saved items and the guest profile. */

const KEYS = {
  CART: 'servicelane_cart_v1',
  LOCATION: 'servicelane_location_v1',
  ADDRESSES: 'servicelane_addresses_v1',
  BOOKINGS: 'servicelane_bookings_v1',
  CUSTOM_CLEANING: 'servicelane_custom_cleaning_v1',
  CONSTRUCTION: 'servicelane_construction_v1',
  SAVED_SERVICES: 'servicelane_saved_services_v1',
  USER: 'servicelane_user_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable — session state is best-effort
  }
}

export const DEFAULT_LOCATION: LocationSelection = {
  city: 'Bengaluru',
  locality: 'Indiranagar',
  pinCode: '560038',
  addressLine: 'Flat 402, Palm Grove Residency, 12th Main Road',
  label: 'Home — Indiranagar',
};

export const localStore = {
  getCart: (): CartItem[] => readStorage<CartItem[]>(KEYS.CART, []),
  saveCart: (items: CartItem[]): void => writeStorage(KEYS.CART, items),

  getLocation: (): LocationSelection => readStorage<LocationSelection>(KEYS.LOCATION, DEFAULT_LOCATION),
  saveLocation: (loc: LocationSelection): void => writeStorage(KEYS.LOCATION, loc),

  getAddresses: (): SavedAddress[] => readStorage<SavedAddress[]>(KEYS.ADDRESSES, DEFAULT_SAVED_ADDRESSES),
  saveAddresses: (addresses: SavedAddress[]): void => writeStorage(KEYS.ADDRESSES, addresses),

  getBookings: (): BookingRecord[] => readStorage<BookingRecord[]>(KEYS.BOOKINGS, []),
  createBooking: (booking: BookingRecord): BookingRecord[] => {
    const next = [booking, ...localStore.getBookings()];
    writeStorage(KEYS.BOOKINGS, next);
    return next;
  },
  updateBookingStatus: (bookingId: string, status: BookingStatus): BookingRecord[] => {
    const next = localStore.getBookings().map((b) => (b.id === bookingId ? { ...b, status } : b));
    writeStorage(KEYS.BOOKINGS, next);
    return next;
  },

  getCustomCleaningRequests: (): CustomCleaningRequest[] =>
    readStorage<CustomCleaningRequest[]>(KEYS.CUSTOM_CLEANING, []),
  createCustomCleaningRequest: (req: CustomCleaningRequest): CustomCleaningRequest[] => {
    const next = [req, ...localStore.getCustomCleaningRequests()];
    writeStorage(KEYS.CUSTOM_CLEANING, next);
    return next;
  },

  getConstructionRequests: (): ConstructionQuoteRequest[] =>
    readStorage<ConstructionQuoteRequest[]>(KEYS.CONSTRUCTION, []),
  createConstructionRequest: (req: ConstructionQuoteRequest): ConstructionQuoteRequest[] => {
    const next = [req, ...localStore.getConstructionRequests()];
    writeStorage(KEYS.CONSTRUCTION, next);
    return next;
  },

  getSavedServiceIds: (): string[] =>
    readStorage<string[]>(KEYS.SAVED_SERVICES, [
      'cleaning-pest-full-home-cleaning-1',
      'appliance-repair-air-conditioner-1',
    ]),
  saveSavedServiceIds: (ids: string[]): void => writeStorage(KEYS.SAVED_SERVICES, ids),

  getUserProfile: (): CustomerProfile | null => readStorage<CustomerProfile | null>(KEYS.USER, null),
  saveUserProfile: (user: CustomerProfile | null): void => writeStorage(KEYS.USER, user),
};