import { getBooking, type PaymentRow } from './dto';
import { all, get, parseJson } from './db';
import { GOOGLE_SHEETS_WEBHOOK_URL, GOOGLE_SHEETS_TOKEN } from './env';
import { toRupees } from './util';
import type { CartItem, LocationSelection } from '../src/types';


const SHEET_TIMEOUT_MS = 15000;
const SHEET_BATCH_SIZE = 50;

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

export async function syncBookingToSheet(bookingId: string): Promise<void> {
  await syncBookingsToSheet([bookingId]);
}

export async function syncBookingsToSheet(bookingIds: string[]): Promise<number> {
  if (!GOOGLE_SHEETS_WEBHOOK_URL || bookingIds.length === 0) return 0;

  const rows: BookingSheetRow[] = [];
  for (const id of bookingIds) {
    const row = await bookingSheetRow(id);
    if (row) rows.push(row);
  }
  if (rows.length === 0) return 0;

  let synced = 0;
  for (let index = 0; index < rows.length; index += SHEET_BATCH_SIZE) {
    const batch = rows.slice(index, index + SHEET_BATCH_SIZE);
    const delivered = await postBatch(batch);
    synced += delivered;
  }
  return synced;
}

async function postBatch(batch: BookingSheetRow[]): Promise<number> {
  try {
    const response = await fetch(GOOGLE_SHEETS_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(GOOGLE_SHEETS_TOKEN ? { 'x-sheets-token': GOOGLE_SHEETS_TOKEN } : {}),
      },
      body: JSON.stringify({ action: 'upsert', bookings: batch }),
      signal: AbortSignal.timeout(SHEET_TIMEOUT_MS),
    });

    const result = await response.json().catch(() => null);
    if (!response.ok || !result || result.ok !== true) {
      const reason = result?.error ?? `HTTP ${response.status}`;
      console.error(`[sheets] sync failed for ${batch.length} booking(s): ${reason}`);
      return 0;
    }
    return batch.length;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[sheets] sync failed for ${batch.length} booking(s): ${reason}`);
    return 0;
  }
}
