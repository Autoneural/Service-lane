import { getBooking, type LeadRow, type PaymentRow } from './dto';
import { all, get, parseJson } from './db';
import { GOOGLE_SHEETS_WEBHOOK_URL, GOOGLE_SHEETS_TOKEN } from './env';
import { toRupees } from './util';
import type { CartItem, LocationSelection } from '../src/types';


const SHEET_TIMEOUT_MS = 15000;
const SHEET_BATCH_SIZE = 50;

/** A deployment URL that still carries the shipped placeholder never syncs anything. */
export function sheetsConfigured(): boolean {
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(GOOGLE_SHEETS_WEBHOOK_URL)
    && !GOOGLE_SHEETS_WEBHOOK_URL.includes('REPLACE_');
}

export interface BookingSheetRow {
  reference: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  statusLabel: string;
  paymentStatus: string;
  paymentMethod: string;
  paymentMode: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  customerName: string;
  mobile: string;
  email: string;
  city: string;
  locality: string;
  pinCode: string;
  address: string;
  services: string;
  serviceCount: number;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  hasUnpricedItems: boolean;
  assignedTo: string;
  source: string;
  notes: string;
  confirmedAt: string;
  completedAt: string;
  cancelledAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  request_submitted: 'Request Submitted',
  pending_review: 'Pending Review',
  quote_ready: 'Quote Ready',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net Banking',
  wallet: 'Wallet',
  emi: 'EMI',
  cash_after_service: 'Cash After Service',
};

function rupees(paise: number): number {
  return Math.round(toRupees(Number(paise) || 0) * 100) / 100;
}

export async function bookingSheetRow(bookingId: string): Promise<BookingSheetRow | null> {
  const booking = await getBooking(bookingId);
  if (!booking) return null;

  const items = parseJson<CartItem[]>(booking.items_json, []);
  const address = parseJson<LocationSelection>(booking.address_json, { city: '', locality: '', pinCode: '' });
  const payments = await all<PaymentRow>(
    'SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC',
    [booking.id],
  );
  const settled = payments.find((p) => p.status === 'captured') ?? payments[0];
  const assignee = booking.assigned_to
    ? await get<{ name: string }>('SELECT name FROM users WHERE id = ?', [booking.assigned_to])
    : undefined;

  const services = items
    .map((item) => (item.quantity > 1 ? `${item.serviceName} x${item.quantity}` : item.serviceName))
    .join(', ');

  return {
    reference: booking.reference_number,
    createdAt: booking.created_at,
    updatedAt: booking.updated_at,
    status: booking.status,
    statusLabel: STATUS_LABELS[booking.status] ?? booking.status,
    paymentStatus: booking.payment_status,
    paymentMethod: PAYMENT_METHOD_LABELS[booking.payment_method] ?? booking.payment_method,
    paymentMode: settled?.method ?? '',
    razorpayOrderId: booking.razorpay_order_id ?? '',
    razorpayPaymentId: settled?.razorpay_payment_id ?? '',
    customerName: booking.customer_name ?? '',
    mobile: booking.customer_mobile ?? '',
    email: booking.customer_email ?? '',
    city: address.city ?? '',
    locality: address.locality ?? '',
    pinCode: address.pinCode ?? '',
    address: address.addressLine ?? '',
    services,
    serviceCount: items.length,
    subtotal: rupees(booking.subtotal),
    tax: rupees(booking.tax),
    discount: rupees(booking.discount),
    total: rupees(booking.total),
    hasUnpricedItems: booking.has_unpriced_items === 1,
    assignedTo: assignee?.name ?? '',
    source: booking.source,
    notes: booking.notes ?? '',
    confirmedAt: booking.confirmed_at ?? '',
    completedAt: booking.completed_at ?? '',
    cancelledAt: booking.cancelled_at ?? '',
  };
}

export interface LeadSheetRow {
  reference: string;
  createdAt: string;
  updatedAt: string;
  stage: string;
  stageLabel: string;
  type: string;
  typeLabel: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  details: string;
  mediaCount: number;
  assignedTo: string;
  lostReason: string;
  valueEstimate: number;
  wonBooking: string;
}

const LEAD_TYPE_LABELS: Record<string, string> = {
  custom_cleaning: 'Custom Cleaning',
  construction_quote: 'Construction Quote',
  contact: 'Contact Enquiry',
  callback: 'Callback Request',
};

const LEAD_STAGE_LABELS: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  quoted: 'Quoted',
  won: 'Won',
  lost: 'Lost',
};

function leadDetails(formData: Record<string, unknown>): string {
  return Object.entries(formData)
    .filter(([key, value]) => value !== '' && value !== null && value !== undefined && key !== 'mediaNames' && key !== 'photoNames' && key !== 'designDocNames')
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`)
    .join(' | ');
}

export async function leadSheetRow(leadId: string): Promise<LeadSheetRow | null> {
  const lead = await get<LeadRow & { assigned_name?: string | null }>(
    'SELECT l.*, u.name AS assigned_name FROM leads l LEFT JOIN users u ON u.id = l.assigned_to WHERE l.id = ?',
    [leadId],
  );
  if (!lead) return null;

  const media = parseJson<unknown[]>(lead.media_names_json, []);
  return {
    reference: lead.reference_number,
    createdAt: lead.created_at,
    updatedAt: lead.updated_at,
    stage: lead.stage,
    stageLabel: LEAD_STAGE_LABELS[lead.stage] ?? lead.stage,
    type: lead.type,
    typeLabel: LEAD_TYPE_LABELS[lead.type] ?? lead.type,
    name: lead.name ?? '',
    mobile: lead.mobile ?? '',
    email: lead.email ?? '',
    city: lead.city ?? '',
    details: leadDetails(parseJson<Record<string, unknown>>(lead.form_data_json, {})),
    mediaCount: media.length,
    assignedTo: lead.assigned_name ?? '',
    lostReason: lead.lost_reason ?? '',
    valueEstimate: lead.value_estimate ? rupees(lead.value_estimate) : 0,
    wonBooking: lead.won_booking_id ?? '',
  };
}

export async function syncLeadToSheet(leadId: string): Promise<void> {
  await syncLeadsToSheet([leadId]);
}

export async function syncLeadsToSheet(leadIds: string[]): Promise<number> {
  if (!sheetsConfigured() || leadIds.length === 0) return 0;

  const rows: LeadSheetRow[] = [];
  for (const id of leadIds) {
    const row = await leadSheetRow(id);
    if (row) rows.push(row);
  }
  if (rows.length === 0) return 0;

  let synced = 0;
  for (let index = 0; index < rows.length; index += SHEET_BATCH_SIZE) {
    const batch = rows.slice(index, index + SHEET_BATCH_SIZE);
    const delivered = await postRows(batch, 'leads', 'lead');
    synced += delivered;
  }
  return synced;
}

export async function syncBookingToSheet(bookingId: string): Promise<void> {
  await syncBookingsToSheet([bookingId]);
}
export async function syncBookingsToSheet(bookingIds: string[]): Promise<number> {
  if (!sheetsConfigured() || bookingIds.length === 0) return 0;

  const rows: BookingSheetRow[] = [];
  for (const id of bookingIds) {
    const row = await bookingSheetRow(id);
    if (row) rows.push(row);
  }
  if (rows.length === 0) return 0;

  let synced = 0;
  for (let index = 0; index < rows.length; index += SHEET_BATCH_SIZE) {
    const batch = rows.slice(index, index + SHEET_BATCH_SIZE);
    const delivered = await postRows(batch, 'bookings', 'booking');
    synced += delivered;
  }
  return synced;
}

async function postRows<T>(batch: T[], key: 'bookings' | 'leads', noun: string): Promise<number> {
  try {
    const endpoint = new URL(GOOGLE_SHEETS_WEBHOOK_URL);
    if (GOOGLE_SHEETS_TOKEN && !endpoint.searchParams.has('token')) {
      endpoint.searchParams.set('token', GOOGLE_SHEETS_TOKEN);
    }
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(GOOGLE_SHEETS_TOKEN ? { 'x-sheets-token': GOOGLE_SHEETS_TOKEN } : {}),
      },
      body: JSON.stringify({ action: 'upsert', [key]: batch }),
      signal: AbortSignal.timeout(SHEET_TIMEOUT_MS),
    });

    const result = await response.json().catch(() => null);
    if (!response.ok || !result || result.ok !== true) {
      const reason = result?.error ?? `HTTP ${response.status}`;
      console.error(`[sheets] sync failed for ${batch.length} ${noun}(s): ${reason}`);
      return 0;
    }
    return batch.length;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[sheets] sync failed for ${batch.length} ${noun}(s): ${reason}`);
    return 0;
  }
}
