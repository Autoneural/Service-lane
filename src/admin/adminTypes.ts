import type { BookingRecord, CartItem, PaymentStatus } from '../types';

/* Response shapes returned by the /api/admin endpoints (server/dto.ts). */

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'manager' | 'support';
  isActive?: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface BookingDTO extends BookingRecord {
  statusLabel: string;
  paymentStatus: PaymentStatus;
  subtotalPaise: number;
  taxPaise: number;
  discountPaise: number;
  totalPaise: number;
  customerId: string;
  razorpayOrderId: string | null;
  assignedTo: string | null;
  source: string;
  updatedAt: string;
}

export type LeadStage = 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
export type LeadType = 'custom_cleaning' | 'construction_quote' | 'contact' | 'callback' | 'booking';

export interface LeadDTO {
  id: string;
  referenceNumber: string;
  type: LeadType;
  stage: LeadStage;
  customerId: string | null;
  name: string;
  mobile: string;
  email: string;
  city: string;
  formData: Record<string, unknown>;
  mediaNames: string[];
  assignedTo: string | null;
  assigneeName: string | null;
  lostReason: string | null;
  valueEstimatePaise: number | null;
  valueEstimateFormatted: string | null;
  createdAt: string;
  updatedAt: string;
  wonBookingId: string | null;
  notesCount: number;
  summary: string;
}

export interface CustomerDTO {
  id: string;
  name: string;
  email: string;
  mobile: string;
  city: string;
  locality: string;
  pinCode: string;
  addressLine: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  bookingsCount: number;
  lifetimeValuePaise: number;
  lifetimeValueFormatted: string;
}

export interface PaymentDTO {
  id: string;
  bookingId: string;
  bookingReference: string;
  customerName: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  amountPaise: number;
  amountFormatted: string;
  currency: string;
  method: string;
  status: 'created' | 'captured' | 'failed' | 'refunded' | 'partially_refunded';
  simulated: boolean;
  signatureVerified: boolean;
  failureReason: string | null;
  refundAmountPaise: number;
  refundedAt: string | null;
  createdAt: string;
  capturedAt: string | null;
  events: unknown[];
}

export interface NoteDTO {
  id: string;
  entityType: string;
  entityId: string;
  authorId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface TaskDTO {
  id: string;
  title: string;
  description: string;
  entityType: string | null;
  entityId: string | null;
  assignedTo: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'open' | 'done';
  createdAt: string;
  completedAt: string | null;
}

export interface ActivityDTO {
  id: string;
  actorId: string | null;
  actorName: string;
  entityType: string | null;
  entityId: string | null;
  action: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface DashboardResponse {
  kpis: {
    ordersToday: number;
    orders7d: number;
    orders30d: number;
    revenue30dPaise: number;
    revenueAllTimePaise: number;
    pendingPayments: number;
    unpaidBookings: number;
    leadsNew: number;
    pipelineValuePaise: number;
    openTasks: number;
    customers: number;
    refundedPaise: number;
    simulatedPayments: number;
  };
  revenueSeries: { date: string; label: string; revenuePaise: number; orders: number }[];
  ordersByStatus: { status: string; label: string; count: number }[];
  leadsByStage: { stage: string; count: number; valuePaise: number }[];
  recentOrders: BookingDTO[];
  recentLeads: LeadDTO[];
  tasks: TaskDTO[];
  activity: ActivityDTO[];
}

export interface OrdersResponse {
  bookings: BookingDTO[];
  pagination: Pagination;
  totals: { subtotalPaise: number; totalPaise: number };
  statuses: string[];
}

export interface OrderDetailResponse {
  booking: BookingDTO;
  customer: CustomerDTO | null;
  payments: PaymentDTO[];
  notes: NoteDTO[];
  lead: LeadDTO | null;
  addresses: Array<Record<string, unknown>>;
}

export interface LeadsResponse {
  leads: LeadDTO[];
  pagination: Pagination;
  stages: LeadStage[];
  pipeline: { stage: string; count: number; valuePaise: number }[];
}

export interface LeadDetailResponse {
  lead: LeadDTO;
  notes: NoteDTO[];
  tasks: TaskDTO[];
  customer: CustomerDTO | null;
  relatedBookings: BookingDTO[];
}

export interface CustomersResponse {
  customers: CustomerDTO[];
  pagination: Pagination;
}

export interface CustomerDetailResponse {
  customer: CustomerDTO;
  bookings: BookingDTO[];
  leads: LeadDTO[];
  payments: PaymentDTO[];
  notes: NoteDTO[];
  addresses: Array<Record<string, unknown>>;
}

export interface PaymentsResponse {
  payments: PaymentDTO[];
  pagination: Pagination;
  totals: { capturedPaise: number; refundedPaise: number };
  mode: 'live' | 'simulated';
}

export interface AdminService {
  slug: string;
  id: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  subcategoryName: string;
  bookingModel: 'fixed' | 'diagnostic' | 'subscription' | 'quote';
  priceLabel: string;
  demoPrice: number | null;
  effectivePricePaise: number | null;
  effectivePriceFormatted: string | null;
  isActive: boolean;
  overridden: boolean;
  popular: boolean;
}

export interface SettingsResponse {
  settings: Record<string, string>;
  editableKeys: string[];
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
}

export const BOOKING_STATUS_STYLES: Record<string, string> = {
  'Request Submitted': 'bg-sky-50 text-sky-700 border-sky-200',
  'Pending Review': 'bg-amber-50 text-amber-700 border-amber-200',
  'Quote Ready': 'bg-violet-50 text-violet-700 border-violet-200',
  Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-[#EAF2E9] text-[#153F2D] border-[#153F2D]/20',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export const PAYMENT_STATUS_STYLES: Record<string, string> = {
  unpaid: 'bg-gray-50 text-gray-600 border-gray-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  partially_refunded: 'bg-orange-50 text-orange-700 border-orange-200',
  refunded: 'bg-slate-100 text-slate-600 border-slate-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
};

export const LEAD_STAGE_STYLES: Record<string, string> = {
  new: 'bg-sky-50 text-sky-700 border-sky-200',
  contacted: 'bg-amber-50 text-amber-700 border-amber-200',
  quoted: 'bg-violet-50 text-violet-700 border-violet-200',
  won: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lost: 'bg-red-50 text-red-700 border-red-200',
};

export const LEAD_TYPE_LABELS: Record<string, string> = {
  custom_cleaning: 'Custom Cleaning',
  construction_quote: 'Construction Quote',
  contact: 'Contact Form',
  callback: 'Callback Request',
  booking: 'Booking',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: 'Unpaid',
  pending: 'Payment Pending',
  paid: 'Paid',
  partially_refunded: 'Partially Refunded',
  refunded: 'Refunded',
  failed: 'Failed',
};

export const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  support: 'Support',
};

export type { CartItem };