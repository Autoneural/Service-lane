import { all, get, parseJson, run } from './db';
import { nowIso, newId } from './util';
import { getBooking, type PaymentRow } from './dto';
import { logActivity } from './activity';
import { syncBookingToSheet } from './googleSheets';

/** Payment record lifecycle shared by checkout verification, webhooks and admin refunds. */

export async function findPaymentByOrder(orderId: string): Promise<PaymentRow | undefined> {
  return get<PaymentRow>('SELECT * FROM payments WHERE razorpay_order_id = ?', [orderId]);
}

export async function findPaymentByPaymentId(paymentId: string): Promise<PaymentRow | undefined> {
  return get<PaymentRow>('SELECT * FROM payments WHERE razorpay_payment_id = ?', [paymentId]);
}

export async function paymentsForBooking(bookingId: string): Promise<PaymentRow[]> {
  return all<PaymentRow>('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC', [bookingId]);
}

export async function createPayment(input: {
  bookingId: string;
  orderId: string;
  amountPaise: number;
  currency?: string;
  simulated: boolean;
}): Promise<PaymentRow> {
  const id = newId('pay');
  await run(
    `INSERT INTO payments (id, booking_id, razorpay_order_id, amount, currency, status, simulated, events_json, created_at)
     VALUES (?, ?, ?, ?, ?, 'created', ?, '[]', ?)`,
    [id, input.bookingId, input.orderId, input.amountPaise, input.currency ?? 'INR', input.simulated ? 1 : 0, nowIso()],
  );
  const row = await get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [id]);
  if (!row) throw new Error('Payment row disappeared immediately after insert');
  return row;
}

async function appendEvent(payment: PaymentRow, event: Record<string, unknown>): Promise<void> {
  const events = parseJson<Record<string, unknown>[]>(payment.events_json, []);
  events.push({ ...event, at: nowIso() });
  await run('UPDATE payments SET events_json = ? WHERE id = ?', [JSON.stringify(events), payment.id]);
}

export async function markCaptured(input: {
  payment: PaymentRow;
  paymentId: string;
  method?: string;
  signatureVerified: boolean;
  source: 'checkout' | 'webhook';
}): Promise<PaymentRow> {
  const now = nowIso();
  const updated = await run(
    `UPDATE payments
     SET status = 'captured', razorpay_payment_id = ?, method = ?, signature_verified = ?,
         captured_at = COALESCE(captured_at, ?)
     WHERE id = ? AND status NOT IN ('captured', 'partially_refunded', 'refunded')`,
    [input.paymentId, input.method ?? null, input.signatureVerified ? 1 : 0, now, input.payment.id],
  );
  if (updated.changes === 0) {
    // A concurrent callback already captured this payment; return that record.
    const current = await get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [input.payment.id]);
    if (!current) throw new Error('Payment row disappeared during capture');
    return current;
  }
  await appendEvent(input.payment, {
    type: `payment.captured:${input.source}`,
    paymentId: input.paymentId,
    signatureVerified: input.signatureVerified,
  });
  const booking = await getBooking(input.payment.booking_id);
  if (booking && booking.payment_status !== 'paid' && booking.payment_status !== 'partially_refunded' && booking.payment_status !== 'refunded') {
    await run("UPDATE bookings SET payment_status = 'paid', status = CASE WHEN status = 'request_submitted' THEN 'confirmed' ELSE status END, updated_at = ?, confirmed_at = COALESCE(confirmed_at, ?) WHERE id = ?", [now, now, booking.id]);
  }
  await logActivity({
    entityType: 'booking',
    entityId: input.payment.booking_id,
    action: 'payment_captured',
    meta: { paymentId: input.paymentId, source: input.source, amount: input.payment.amount },
  });
  await syncBookingToSheet(input.payment.booking_id);
  const row = await get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [input.payment.id]);
  if (!row) throw new Error('Payment row disappeared after capture');
  return row;
}

/**
 * Records a failed or abandoned online payment.
 *
 * An online booking only becomes confirmed once money is captured, so an
 * unresolvable attempt means the booking itself is cancelled rather than left
 * in a half-created state. Already-cancelled and completed bookings are left
 * alone.
 */
export async function markFailed(payment: PaymentRow, reason: string, source: 'checkout' | 'webhook'): Promise<void> {
  if (payment.status === 'captured' || payment.status === 'refunded' || payment.status === 'partially_refunded') return;
  if (payment.status === 'failed') return;
  const now = nowIso();
  const updated = await run(
    "UPDATE payments SET status = 'failed', failure_reason = ? WHERE id = ? AND status IN ('created', 'failed')",
    [reason, payment.id],
  );
  if (updated.changes === 0) return;
  await run(
    `UPDATE bookings
     SET payment_status = CASE WHEN payment_status IN ('paid', 'refunded', 'partially_refunded') THEN payment_status ELSE 'failed' END,
         status = CASE WHEN status IN ('cancelled', 'completed', 'confirmed', 'in_progress') THEN status ELSE 'cancelled' END,
         cancelled_at = CASE WHEN status IN ('cancelled', 'completed', 'confirmed', 'in_progress') THEN cancelled_at ELSE COALESCE(cancelled_at, ?) END,
         updated_at = ?
     WHERE id = ?`,
    [now, now, payment.booking_id],
  );
  await appendEvent(payment, { type: `payment.failed:${source}`, reason });
  await logActivity({
    entityType: 'booking',
    entityId: payment.booking_id,
    action: 'payment_failed',
    meta: { reason, source },
  });
  await syncBookingToSheet(payment.booking_id);
}

export async function applyRefund(payment: PaymentRow, amountPaise: number, refundId: string, simulated: boolean): Promise<PaymentRow> {
  if (payment.status !== 'captured' && payment.status !== 'partially_refunded') {
    throw new Error('Only a captured payment can be refunded');
  }
  const total = Math.min(amountPaise, payment.amount - payment.refund_amount);
  const refundedTotal = payment.refund_amount + total;
  const fullyRefunded = refundedTotal >= payment.amount;
  const now = nowIso();
  await run(
    `UPDATE payments
     SET status = ?, refund_amount = ?, refunded_at = COALESCE(refunded_at, ?)
     WHERE id = ?`,
    [fullyRefunded ? 'refunded' : 'partially_refunded', refundedTotal, now, payment.id],
  );
  await run(
    `UPDATE bookings SET payment_status = ?, updated_at = ? WHERE id = ?`,
    [fullyRefunded ? 'refunded' : 'partially_refunded', now, payment.booking_id],
  );
  await appendEvent(payment, { type: 'refund.processed', refundId, amount: total, simulated });
  await logActivity({
    entityType: 'payment',
    entityId: payment.id,
    action: 'payment_refunded',
    meta: { refundId, amount: total, simulated },
  });
  await syncBookingToSheet(payment.booking_id);
  const row = await get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [payment.id]);
  if (!row) throw new Error('Payment row disappeared after refund');
  return row;
}