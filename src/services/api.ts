import type {
  BookingRecord,
  ConstructionQuoteRequest,
  ContactFormPayload,
  CustomCleaningRequest,
  CustomerProfile,
  LocationSelection,
  SavedAddress,
} from '../types';

/**
 * Thin fetch wrapper shared by the storefront, customer auth, and the admin panel.
 */

const BASE = '/api';
const ADMIN_TOKEN_KEY = 'servicelane_admin_token';
const CUSTOMER_TOKEN_KEY = 'servicelane_customer_token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAdminToken(): string | null {
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // storage unavailable — session simply won't persist
  }
}

export function getCustomerToken(): string | null {
  try {
    return window.localStorage.getItem(CUSTOMER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setCustomerToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
    else window.localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  } catch {
    // storage unavailable — session simply won't persist
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  admin?: boolean;
  customer?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.admin) {
    const token = getAdminToken();
    if (token) headers.authorization = `Bearer ${token}`;
  } else if (options.customer) {
    const token = getCustomerToken();
    if (token) headers.authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server');
  }

  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof payload.error === 'string' ? payload.error : `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }
  return payload as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown, admin = false) => request<T>(path, { method: 'POST', body, admin }),
  patch: <T>(path: string, body?: unknown, admin = true) => request<T>(path, { method: 'PATCH', body, admin }),
  del: <T>(path: string, admin = true) => request<T>(path, { method: 'DELETE', admin }),
};

/* ---------------------------------- storefront ---------------------------------- */

export interface StorefrontConfig {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  currency: string;
  taxPercent: number;
  paymentMode: 'live' | 'simulated';
  razorpayKeyId: string;
  onlinePaymentsEnabled: boolean;
  codEnabled: boolean;
}

export interface CreateBookingPayload {
  customer: {
    name: string;
    mobile: string;
    email?: string;
    city: string;
    locality?: string;
    pinCode?: string;
    addressLine?: string;
    landmark?: string;
  };
  saveAddress?: boolean;
  addressLabel?: string;
  items: Array<{
    serviceSlug: string;
    quantity: number;
    preferredDate?: string;
    preferredSlot?: string;
    packageVariant?: string;
    issueType?: string;
    issueDescription?: string;
    durationHours?: string;
    visitsCount?: number;
    scheduleFrequency?: string;
    paintBrand?: string;
    notes?: string;
  }>;
  paymentMethod?: 'upi' | 'card' | 'cash_after_service';
  notes?: string;
  location?: LocationSelection;
}

export interface CreateBookingResult {
  booking: BookingRecord;
  order: { id: string; amountPaise: number; currency: string; receipt: string; simulated: boolean } | null;
  keyId: string | null;
  paymentMode: 'live' | 'simulated';
  requiresPayment: boolean;
}

export interface PaymentVerifyResult {
  verified: boolean;
  alreadyCaptured: boolean;
  payment: { id: string; status: string; amountFormatted: string; razorpayPaymentId: string | null } | null;
  booking: BookingRecord | null;
}

/** The API stores machine status codes and returns the display label alongside. */
function displayStatus<T extends { status: string; statusLabel?: string }>(booking: T): T {
  if (booking.statusLabel) booking.status = booking.statusLabel;
  return booking;
}

export const storefront = {
  config: () => api.get<StorefrontConfig>('/config'),
  createBooking: async (payload: CreateBookingPayload): Promise<CreateBookingResult> => {
    const result = await request<CreateBookingResult>('/bookings', {
      method: 'POST',
      body: payload,
      customer: true,
    });
    return { ...result, booking: displayStatus(result.booking) };
  },
  retryBookingPayment: async (
    reference: string,
    paymentMethod?: 'upi' | 'card' | 'cash_after_service',
  ): Promise<CreateBookingResult> => {
    const result = await request<CreateBookingResult>(
      `/bookings/${encodeURIComponent(reference)}/retry-payment`,
      {
        method: 'POST',
        body: paymentMethod ? { paymentMethod } : undefined,
        customer: true,
      },
    );
    return { ...result, booking: displayStatus(result.booking) };
  },
  verifyPayment: async (payload: {
    bookingId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<PaymentVerifyResult> => {
    const result = await api.post<PaymentVerifyResult>('/payments/verify', payload);
    return { ...result, booking: result.booking ? displayStatus(result.booking) : null };
  },
  reportPaymentFailure: (payload: { razorpay_order_id: string; reason: string }) =>
    api.post<{ status: string }>('/payments/failed', payload),
  trackBooking: async (reference: string, mobile: string) => {
    const result = await api.get<{ booking: BookingRecord; payments: unknown[] }>(
      `/bookings/track?reference=${encodeURIComponent(reference)}&mobile=${encodeURIComponent(mobile)}`,
    );
    return { ...result, booking: displayStatus(result.booking) };
  },
  cancelBooking: async (reference: string, mobile: string) => {
    const result = await api.post<{ booking: BookingRecord }>(`/bookings/${encodeURIComponent(reference)}/cancel`, {
      mobile,
    });
    return { ...result, booking: displayStatus(result.booking) };
  },
  submitCustomCleaning: (data: CustomCleaningRequest['data']) =>
    api.post<{ lead: { referenceNumber: string; stage: string } }>('/quotes/custom-cleaning', { data }),
  submitConstruction: (data: ConstructionQuoteRequest['data']) =>
    api.post<{ lead: { referenceNumber: string; stage: string } }>('/quotes/construction', { data }),
  submitContact: (payload: ContactFormPayload) => api.post<{ lead: { referenceNumber: string } }>('/quotes/contact', payload),
};

/* --------------------------------- customer auth -------------------------------- */

export interface ServerLeadRecord {
  id: string;
  referenceNumber: string;
  type: 'custom_cleaning' | 'construction_quote' | 'contact' | 'callback' | 'booking';
  stage: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  formData: Record<string, unknown>;
  mediaNames: string[];
  createdAt: string;
}

export interface CustomerAuthBundle {
  customer: CustomerProfile;
  bookings: BookingRecord[];
  quotes: ServerLeadRecord[];
  addresses: SavedAddress[];
  savedServiceIds: string[];
}

function normaliseBundle(raw: CustomerAuthBundle): CustomerAuthBundle {
  return {
    ...raw,
    bookings: raw.bookings.map(displayStatus),
  };
}

export const customerApi = {
  requestOtp: (email: string, purpose: 'login' | 'signup' | 'reset') =>
    api.post<{ sent: boolean; message: string }>('/auth/request-otp', { email, purpose }),
  signup: async (payload: { name: string; mobile: string; email: string; password: string; otp: string }) => {
    const res = await api.post<{ token: string } & CustomerAuthBundle>('/auth/signup', payload);
    setCustomerToken(res.token);
    return normaliseBundle(res);
  },
  loginWithPassword: async (identifier: string, password: string) => {
    const res = await api.post<{ token: string } & CustomerAuthBundle>('/auth/login', { identifier, password });
    setCustomerToken(res.token);
    return normaliseBundle(res);
  },
  loginWithOtp: async (email: string, otp: string) => {
    const res = await api.post<{ token: string } & CustomerAuthBundle>('/auth/login', { email, otp });
    setCustomerToken(res.token);
    return normaliseBundle(res);
  },
  resetPassword: (payload: { email: string; otp: string; newPassword: string }) =>
    api.post<{ reset: boolean; message: string }>('/auth/reset-password', payload),
  me: async () => normaliseBundle(await request<CustomerAuthBundle>('/auth/me', { customer: true })),
  updateMe: async (body: {
    name?: string;
    mobile?: string;
    savedServiceIds?: string[];
    addAddress?: Omit<SavedAddress, 'id'>;
    removeAddressId?: string;
  }) => normaliseBundle(await request<CustomerAuthBundle>('/auth/me', { method: 'PATCH', body, customer: true })),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ updated: boolean }>('/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
      customer: true,
    }),
  logout: () => setCustomerToken(null),
};

/* ------------------------------------ admin ------------------------------------- */

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'manager' | 'support';
}

export const adminApi = {
  login: async (email: string, password: string): Promise<AdminUser> => {
    const result = await api.post<{ token: string; user: AdminUser }>('/admin/auth/login', { email, password });
    setAdminToken(result.token);
    return result.user;
  },
  requestReset: (email: string) => api.post<{ sent: boolean; message: string }>('/admin/auth/request-reset', { email }),
  resetPassword: (email: string, otp: string, newPassword: string) =>
    api.post<{ reset: boolean; message: string }>('/admin/auth/reset-password', { email, otp, newPassword }),
  logout: () => setAdminToken(null),
  me: () => request<{ user: AdminUser | null }>('/admin/auth/me', { admin: true }),
  get: <T>(path: string) => request<T>(path, { admin: true }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body, admin: true }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body, admin: true }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE', admin: true }),
};

/* ------------------------------------- misc ------------------------------------- */

export function formatINR(paise: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(paise / 100)}`;
}

export function formatDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = {}): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', ...opts });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}