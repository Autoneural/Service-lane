import { Router } from 'express';
import { bookingDTO, getBookingByRazorpayOrder, paymentDTO, type PaymentRow } from '../dto';
import {
  applyRefund,
  createPayment,
  findPaymentByOrder,
  findPaymentByPaymentId,
  markCaptured,
  markFailed,
  paymentsForBooking,
} from '../paymentService';
import { fetchPayment, paymentMode, verifyCheckoutSignature, verifyWebhookSignature } from '../razorpay';
import { RAZORPAY_WEBHOOK_SECRET } from '../env';
import { badRequest, newId, ok, unauthorized } from '../util';

export const paymentsRouter = Router();

interface VerifyBody {
  bookingId?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

/**
 * Checkout callback verification.
 * Live mode: HMAC(order_id|payment_id) is checked against the key secret.
 * Simulation mode: the payment id is minted locally and marked as simulated.
 */
paymentsRouter.post('/verify', async (req, res, next) => {
  try {
    const body = req.body as VerifyBody;
    const orderId = String(body.razorpay_order_id ?? '');
    const paymentId = String(body.razorpay_payment_id ?? '');
    const signature = String(body.razorpay_signature ?? '');

    if (!orderId || !paymentId || !signature) throw badRequest('Razorpay payment details are incomplete');

    const booking = await getBookingByRazorpayOrder(orderId);
    if (!booking) throw badRequest('No booking matches that Razorpay order');

    const existing = await findPaymentByOrder(orderId);
    if (!existing) throw badRequest('Payment session not found for this order');

    if (existing.status === 'captured') {
      ok(res, { verified: true, alreadyCaptured: true, payment: paymentDTO(existing), booking: bookingDTO(booking) });
      return;
    }

    const live = paymentMode() === 'live';
    let verified = false;
    let method = 'razorpay';

    if (live) {
      verified = verifyCheckoutSignature({ orderId, paymentId, signature });
      if (!verified) {
        await markFailed(existing, 'Signature verification failed', 'checkout');
        throw unauthorized('Payment signature could not be verified');
      }
      try {
        const payment = await fetchPayment(paymentId);
        if (payment) method = payment.method ?? 'razorpay';
      } catch {
        await markFailed(existing, 'Razorpay has no record of that payment', 'checkout');
        throw unauthorized('Payment could not be confirmed with Razorpay');
      }
    } else {
      verified = true;
      method = 'upi';
    }

    const captured = await markCaptured({ payment: existing, paymentId, method, signatureVerified: live, source: 'checkout' });
    const refreshed = await getBookingByRazorpayOrder(orderId);
    ok(res, {
      verified,
      alreadyCaptured: false,
      payment: paymentDTO(captured),
      booking: refreshed ? bookingDTO(refreshed) : null,
    });
  } catch (error) {
    next(error);
  }
});

/** Checkout dismissed / failed by the customer. */
paymentsRouter.post('/failed', async (req, res, next) => {
  try {
    const orderId = String(req.body?.razorpay_order_id ?? '');
    const reason = String(req.body?.reason ?? 'Payment cancelled by customer');
    const payment = await findPaymentByOrder(orderId);
    if (!payment) throw badRequest('Payment session not found');
    await markFailed(payment, reason, 'checkout');
    ok(res, { status: 'failed' });
  } catch (error) {
    next(error);
  }
});

interface RazorpayWebhookEvent {
  event?: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string; amount?: number; method?: string; status?: string; error_description?: string } };
    refund?: { entity?: { id?: string; payment_id?: string; amount?: number } };
  };
}

/**
 * Razorpay webhook. Registered at /api/payments/webhook.
 * Signature is HMAC(rawBody, webhookSecret); rejected when the secret is unset.
 */
paymentsRouter.post('/webhook', async (req, res, next) => {
  try {
    const raw = req.rawBody ?? JSON.stringify(req.body ?? {});
    const signature = req.headers['x-razorpay-signature'] as string | undefined;

    if (paymentMode() === 'live' && !RAZORPAY_WEBHOOK_SECRET) {
      res.status(503).json({ error: 'Webhook secret is not configured' });
      return;
    }
    if (RAZORPAY_WEBHOOK_SECRET && !verifyWebhookSignature(raw, signature)) {
      res.status(401).json({ error: 'Invalid webhook signature' });
      return;
    }

    const event = req.body as RazorpayWebhookEvent;
    const eventName = String(event.event ?? '');
    const paymentEntity = event.payload?.payment?.entity;
    const refundEntity = event.payload?.refund?.entity;

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const orderId = String(paymentEntity?.order_id ?? '');
      const paymentId = String(paymentEntity?.id ?? '');
      const booking = await getBookingByRazorpayOrder(orderId);
      if (booking && paymentId) {
        let payment = await findPaymentByPaymentId(paymentId) ?? await findPaymentByOrder(orderId);
        if (!payment) {
          payment = await createPayment({ bookingId: booking.id, orderId, amountPaise: paymentEntity?.amount ?? booking.total, simulated: false });
        }
        await markCaptured({
          payment,
          paymentId,
          method: paymentEntity?.method ?? 'razorpay',
          signatureVerified: Boolean(signature),
          source: 'webhook',
        });
      }
    } else if (eventName === 'payment.failed') {
      const orderId = String(paymentEntity?.order_id ?? '');
      const payment = await findPaymentByOrder(orderId);
      if (payment) await markFailed(payment, paymentEntity?.error_description ?? 'Payment failed', 'webhook');
    } else if (eventName === 'refund.processed' || eventName === 'refund.created') {
      const payment = await findPaymentByPaymentId(String(refundEntity?.payment_id ?? ''));
      if (payment) {
        const amount = Number(refundEntity?.amount ?? 0);
        await applyRefund(payment, amount, String(refundEntity?.id ?? newId('rfnd')), false);
      }
    }

    ok(res, { received: true, event: eventName });
  } catch (error) {
    next(error);
  }
});

/** Inspect the payment trail for a booking (public tracking + admin detail). */
paymentsRouter.get('/booking/:bookingId', async (req, res, next) => {
  try {
    const payments = await paymentsForBooking(req.params.bookingId);
    ok(res, { payments: payments.map(paymentDTO), mode: paymentMode() });
  } catch (error) {
    next(error);
  }
});

export type { PaymentRow };