import { all, get, parseJson, run } from './db';
import { nowIso, newId } from './util';
import type { PaymentRow } from './dto';
import { getBooking } from './dto';
import { logActivity } from './activity';

/** Payment record lifecycle shared by checkout verification, webhooks and admin refunds. */

export function findPaymentByOrder(orderId: string): PaymentRow | undefined {
  return get<PaymentRow>('SELECT * FROM payments WHERE razorpay_order_id = ?', [orderId]);
}

export function findPaymentByPaymentId(paymentId: string): PaymentRow | undefined {
  return get<PaymentRow>('SELECT * FROM payments WHERE razorpay_payment_id = ?', [paymentId]);
}

export function paymentsForBooking(bookingId: string): PaymentRow[] {
  return all<PaymentRow>('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC', [bookingId]);
}

export function createPayment(input: {
  bookingId: string;
  orderId: string;
  amountPaise: number;
  currency?: string;
  simulated: boolean;
}): PaymentRow {
  const id = newId('pay');
  run(
    `INSERT INTO payments (id, booking_id, razorpay_order_id, amount, currency, status, simulated, events_json, created_at)
     VALUES (?, ?, ?, ?, ?, 'created', ?, '[]', ?)`,
    [id, input.bookingId, input.orderId, input.amountPaise, input.currency ?? 'INR', input.simulated ? 1 : 0, nowIso()],
  );
  return get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [id]) as PaymentRow;
}

function appendEvent(payment: PaymentRow, event: Record<string, unknown>): void {
  const events = parseJson<Record<string, unknown>[]>(payment.events_json, []);
  events.push({ ...event, at: nowIso() });
  run('UPDATE payments SET events_json = ? WHERE id = ?', [JSON.stringify(events), payment.id]);
}

export function markCaptured(input: {
  payment: PaymentRow;
  paymentId: string;
  method?: string;
  signatureVerified: boolean;
  source: 'checkout' | 'webhook';
}): PaymentRow {
  const now = nowIso();
  run(
    `UPDATE payments
     SET status = 'captured', razorpay_payment_id = ?, method = ?, signature_verified = ?,
         captured_at = COALESCE(captured_at, ?)
     WHERE id = ?`,
    [input.paymentId, input.method ?? null, input.signatureVerified ? 1 : 0, now, input.payment.id],
  );
  appendEvent(input.payment, {
    type: `payment.captured:${input.source}`,
    paymentId: input.paymentId,
    signatureVerified: input.signatureVerified,
  });
  const booking = getBooking(input.payment.booking_id);
  if (booking && booking.payment_status !== 'paid' && booking.payment_status !== 'partially_refunded' && booking.payment_status !== 'refunded') {
    run("UPDATE bookings SET payment_status = 'paid', status = CASE WHEN status = 'request_submitted' THEN 'confirmed' ELSE status END, updated_at = ?, confirmed_at = COALESCE(confirmed_at, ?) WHERE id = ?", [
      now,
      now,
      booking.id,
    ]);
  }
  logActivity({
    entityType: 'booking',
    entityId: input.payment.booking_id,
    action: 'payment_captured',
    meta: { paymentId: input.paymentId, source: input.source, amount: input.payment.amount },
  });
  return get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [input.payment.id]) as PaymentRow;
}

export function markFailed(payment: PaymentRow, reason: string, source: 'checkout' | 'webhook'): void {
  run("UPDATE payments SET status = 'failed', failure_reason = ? WHERE id = ?", [reason, payment.id]);
  run("UPDATE bookings SET payment_status = 'failed', updated_at = ? WHERE id = ?", [nowIso(), payment.booking_id]);
  appendEvent(payment, { type: `payment.failed:${source}`, reason });
  logActivity({
    entityType: 'booking',
    entityId: payment.booking_id,
    action: 'payment_failed',
    meta: { reason, source },
  });
}

export function applyRefund(payment: PaymentRow, amountPaise: number, refundId: string, simulated: boolean): PaymentRow {
  const total = Math.min(amountPaise, payment.amount - payment.refund_amount);
  const refundedTotal = payment.refund_amount + total;
  const fullyRefunded = refundedTotal >= payment.amount;
  const now = nowIso();
  run(
    `UPDATE payments
     SET status = ?, refund_amount = ?, refunded_at = COALESCE(refunded_at, ?)
     WHERE id = ?`,
    [fullyRefunded ? 'refunded' : 'partially_refunded', refundedTotal, now, payment.id],
  );
  run(
    `UPDATE bookings SET payment_status = ?, updated_at = ? WHERE id = ?`,
    [fullyRefunded ? 'refunded' : 'partially_refunded', now, payment.booking_id],
  );
  appendEvent(payment, { type: 'refund.processed', refundId, amount: total, simulated });
  logActivity({
    entityType: 'payment',
    entityId: payment.id,
    action: 'payment_refunded',
    meta: { refundId, amount: total, simulated },
  });
  return get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [payment.id]) as PaymentRow;
}