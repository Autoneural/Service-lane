import type { CartItem, LocationSelection } from '../src/types';
import { all, get, parseJson } from './db';
import { formatINR, toRupees } from './util';
import { catalogWithOverrides, findService } from './catalog';

/**
 * Translation layer between SQLite rows and the shapes the frontend already
 * understands (src/types/index.ts). Booking status is returned as the human
 * label the storefront already displays.
 */

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  request_submitted: 'Request Submitted',
  pending_review: 'Pending Review',
  quote_ready: 'Quote Ready',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const BOOKING_STATUSES = Object.keys(BOOKING_STATUS_LABELS);

export const LEAD_STAGES = ['new', 'contacted', 'quoted', 'won', 'lost'] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const LEAD_TYPES = ['custom_cleaning', 'construction_quote', 'contact', 'callback', 'booking'] as const;

export interface BookingRow {
  id: string;
  reference_number: string;
  customer_id: string;
  status: string;
  payment_status: string;
  payment_method: string;
  items_json: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  has_unpriced_items: number;
  razorpay_order_id: string | null;
  address_json: string | null;
  notes: string | null;
  source: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  customer_name?: string;
  customer_mobile?: string;
  customer_email?: string;
}

export interface BookingDTO {
  id: string;
  referenceNumber: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  statusLabel: string;
  paymentStatus: string;
  paymentMethod: string;
  customerName: string;
  mobile: string;
  email: string;
  customerId: string;
  address: string;
  pinCode: string;
  city: string;
  bookingNotes: string;
  items: CartItem[];
  demoSubtotal: number;
  subtotalPaise: number;
  taxPaise: number;
  discountPaise: number;
  totalPaise: number;
  hasUnpricedItems: boolean;
  razorpayOrderId: string | null;
  assignedTo: string | null;
  source: string;
  /** Non-null when the booking was created from a CRM lead. */
  leadId: string | null;
}

export function bookingDTO(row: BookingRow): BookingDTO {
  const items = parseJson<CartItem[]>(row.items_json, []);
  const address = parseJson<LocationSelection>(row.address_json, { city: '', locality: '', pinCode: '' });
  const locality = address.locality ?? '';
  const line = address.addressLine ?? '';
  // The address line the customer typed often already contains the locality.
  const parts = [line, locality && !line.toLowerCase().includes(locality.toLowerCase()) ? locality : '']
    .filter(Boolean)
    .join(', ');
  return {
    id: row.id,
    referenceNumber: row.reference_number,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    status: row.status,
    statusLabel: BOOKING_STATUS_LABELS[row.status] ?? row.status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    customerName: row.customer_name ?? '',
    mobile: row.customer_mobile ?? '',
    email: row.customer_email ?? '',
    customerId: row.customer_id,
    address: [parts, address.city ?? '', address.pinCode ?? ''].filter(Boolean).join(', '),
    pinCode: address.pinCode ?? '',
    city: address.city ?? '',
    bookingNotes: row.notes ?? '',
    items,
    demoSubtotal: toRupees(row.subtotal),
    subtotalPaise: row.subtotal,
    taxPaise: row.tax,
    discountPaise: row.discount,
    totalPaise: row.total,
    hasUnpricedItems: row.has_unpriced_items === 1,
    razorpayOrderId: row.razorpay_order_id,
    assignedTo: row.assigned_to,
    source: row.source,
    leadId: null,
  };
}

export const BOOKING_SELECT = `
  b.id, b.reference_number, b.customer_id, b.status, b.payment_status, b.payment_method,
  b.items_json, b.subtotal, b.tax, b.discount, b.total, b.has_unpriced_items,
  b.razorpay_order_id, b.address_json, b.notes, b.source, b.assigned_to,
  b.created_at, b.updated_at, b.confirmed_at, b.completed_at, b.cancelled_at,
  c.name AS customer_name, c.mobile AS customer_mobile, c.email AS customer_email
`;

export function getBooking(id: string): BookingRow | undefined {
  return get<BookingRow>(`SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.id = ?`, [id]);
}

export function getBookingByReference(reference: string): BookingRow | undefined {
  return get<BookingRow>(`SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.reference_number = ?`, [reference]);
}

export function getBookingByRazorpayOrder(orderId: string): BookingRow | undefined {
  return get<BookingRow>(`SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.razorpay_order_id = ?`, [orderId]);
}

export interface LeadRow {
  id: string;
  reference_number: string;
  type: string;
  stage: string;
  customer_id: string | null;
  name: string | null;
  mobile: string | null;
  email: string | null;
  city: string | null;
  form_data_json: string;
  media_names_json: string;
  assigned_to: string | null;
  lost_reason: string | null;
  value_estimate: number | null;
  created_at: string;
  updated_at: string;
  won_booking_id: string | null;
  assignee_name?: string;
  assignee_email?: string;
  notes_count?: number;
}

export interface LeadDTO {
  id: string;
  referenceNumber: string;
  type: string;
  stage: string;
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

function leadSummary(type: string, formData: Record<string, unknown>): string {
  const pick = (...keys: string[]): string => {
    for (const key of keys) {
      const value = formData[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (typeof value === 'number') return String(value);
      if (Array.isArray(value) && value.length) return value.join(', ');
    }
    return '';
  };
  switch (type) {
    case 'custom_cleaning':
      return pick('propertyType', 'projectType') ? `${pick('propertyType')} · ${pick('approxAreaSqFt')} sq ft` : 'Custom cleaning enquiry';
    case 'construction_quote':
      return pick('projectType') ? `${pick('projectType')} · ${pick('budgetRange')}` : 'Construction enquiry';
    case 'contact':
      return pick('subject', 'message') || 'Contact form submission';
    default:
      return pick('interest', 'subject', 'message') || 'Callback request';
  }
}

export function leadDTO(row: LeadRow): LeadDTO {
  const formData = parseJson<Record<string, unknown>>(row.form_data_json, {});
  return {
    id: row.id,
    referenceNumber: row.reference_number,
    type: row.type,
    stage: row.stage,
    customerId: row.customer_id,
    name: row.name ?? '',
    mobile: row.mobile ?? '',
    email: row.email ?? '',
    city: row.city ?? '',
    formData,
    mediaNames: parseJson<string[]>(row.media_names_json, []),
    assignedTo: row.assigned_to,
    assigneeName: row.assignee_name ?? null,
    lostReason: row.lost_reason,
    valueEstimatePaise: row.value_estimate,
    valueEstimateFormatted: row.value_estimate === null ? null : formatINR(row.value_estimate),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    wonBookingId: row.won_booking_id,
    notesCount: Number(row.notes_count ?? 0),
    summary: leadSummary(row.type, formData),
  };
}

export interface CustomerRow {
  id: string;
  name: string;
  email: string | null;
  mobile: string;
  city: string | null;
  locality: string | null;
  pin_code: string | null;
  address_line: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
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

export function customerDTO(row: CustomerRow, stats?: { bookingsCount: number; lifetimeValuePaise: number }): CustomerDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? '',
    mobile: row.mobile,
    city: row.city ?? '',
    locality: row.locality ?? '',
    pinCode: row.pin_code ?? '',
    addressLine: row.address_line ?? '',
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    bookingsCount: stats?.bookingsCount ?? 0,
    lifetimeValuePaise: stats?.lifetimeValuePaise ?? 0,
    lifetimeValueFormatted: formatINR(stats?.lifetimeValuePaise ?? 0),
  };
}

export interface PaymentRow {
  id: string;
  booking_id: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  method: string | null;
  status: string;
  simulated: number;
  signature_verified: number;
  failure_reason: string | null;
  refund_amount: number;
  refunded_at: string | null;
  events_json: string | null;
  created_at: string;
  captured_at: string | null;
  reference_number?: string;
  customer_name?: string;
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
  status: string;
  simulated: boolean;
  signatureVerified: boolean;
  failureReason: string | null;
  refundAmountPaise: number;
  refundedAt: string | null;
  createdAt: string;
  capturedAt: string | null;
  events: unknown[];
}

export function paymentDTO(row: PaymentRow): PaymentDTO {
  return {
    id: row.id,
    bookingId: row.booking_id,
    bookingReference: row.reference_number ?? '',
    customerName: row.customer_name ?? '',
    razorpayOrderId: row.razorpay_order_id,
    razorpayPaymentId: row.razorpay_payment_id,
    amountPaise: row.amount,
    amountFormatted: formatINR(row.amount),
    currency: row.currency,
    method: row.method ?? 'unknown',
    status: row.status,
    simulated: row.simulated === 1,
    signatureVerified: row.signature_verified === 1,
    failureReason: row.failure_reason,
    refundAmountPaise: row.refund_amount,
    refundedAt: row.refunded_at,
    createdAt: row.created_at,
    capturedAt: row.captured_at,
    events: parseJson<unknown[]>(row.events_json, []),
  };
}

export interface NoteRow {
  id: string;
  entity_type: string;
  entity_id: string;
  author_id: string | null;
  author_name: string | null;
  body: string;
  created_at: string;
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

export function noteDTO(row: NoteRow): NoteDTO {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    authorId: row.author_id,
    authorName: row.author_name ?? 'System',
    body: row.body,
    createdAt: row.created_at,
  };
}

export interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  entity_type: string | null;
  entity_id: string | null;
  assigned_to: string | null;
  due_date: string | null;
  priority: string;
  status: string;
  created_at: string;
  completed_at: string | null;
  assignee_name?: string;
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
  priority: string;
  status: string;
  createdAt: string;
  completedAt: string | null;
}

export function taskDTO(row: TaskRow): TaskDTO {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    entityType: row.entity_type,
    entityId: row.entity_id,
    assignedTo: row.assigned_to,
    assigneeName: row.assignee_name ?? null,
    dueDate: row.due_date,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

export interface UserAdminDTO {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

/** Service rows for the admin catalogue screen, including admin overrides. */
export function adminServices() {
  return catalogWithOverrides().flatMap((category) =>
    category.subcategories.flatMap((sub) =>
      sub.services.map((service) => {
        const effective = findService(service.slug);
        return {
          slug: service.slug,
          id: service.id,
          name: service.name,
          categorySlug: category.slug,
          categoryName: category.name,
          subcategoryName: sub.name,
          bookingModel: service.bookingModel,
          priceLabel: service.priceLabel,
          demoPrice: service.demoPrice ?? null,
          effectivePricePaise: effective?.effectivePricePaise ?? null,
          effectivePriceFormatted: effective?.effectivePricePaise == null ? null : formatINR(effective.effectivePricePaise),
          isActive: effective?.isActive ?? true,
          overridden: effective?.overridden ?? false,
          popular: service.popular ?? false,
        };
      }),
    ),
  );
}

export function notesFor(entityType: string, entityId: string): NoteDTO[] {
  return all<NoteRow>(
    `SELECT id, entity_type, entity_id, author_id, author_name, body, created_at
     FROM notes WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC`,
    [entityType, entityId],
  ).map(noteDTO);
}

export { all as allRows, get as getRow };