import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, SIMULATE_PAYMENTS } from './env';
import { HttpError, hmacSha256Hex, newId, safeEqual } from './util';

/**
 * Razorpay client wrapper.
 *
 * When real credentials are absent (or still placeholders) the same functions
 * run in *simulation mode*: ids and signatures are generated locally so the
 * checkout, verification, webhook and refund code paths can all be exercised
 * end to end. Flip .env to live keys and simulation disables itself.
 */

export interface RazorpayOrder {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  simulated: boolean;
  notes?: Record<string, string>;
}

export interface RazorpayPayment {
  id: string;
  entity: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  simulated: boolean;
}

let client: Razorpay | null = null;

function getClient(): Razorpay | null {
  if (SIMULATE_PAYMENTS) return null;
  if (!client) {
    client = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
  }
  return client;
}

interface RazorpayApiError {
  statusCode?: number;
  error?: { description?: string; reason?: string; code?: string };
}

/** Razorpay SDK failures become a readable 4xx/5xx instead of a bare 500. */
async function callRazorpay<T>(fallback: string, call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (err) {
    const api = err as RazorpayApiError;
    const detail = api?.error?.description ?? api?.error?.reason ?? api?.error?.code;
    const status = api?.statusCode === 404 ? 404 : api?.statusCode && api.statusCode < 500 ? 400 : 502;
    throw new HttpError(status, detail ? `Razorpay: ${detail}` : fallback);
  }
}

export function paymentMode(): 'live' | 'simulated' {
  return SIMULATE_PAYMENTS ? 'simulated' : 'live';
}

export async function createOrder(params: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  const amount = Math.max(100, Math.round(params.amountPaise));
  const notes = params.notes ?? {};
  const rzp = getClient();

  if (!rzp) {
    return {
      id: `order_sim_${crypto.randomBytes(10).toString('hex')}`,
      entity: 'order',
      amount,
      currency: 'INR',
      receipt: params.receipt,
      status: 'created',
      simulated: true,
      notes,
    };
  }

  const order = await callRazorpay('Razorpay could not create the order', () => rzp.orders.create({ amount, currency: 'INR', receipt: params.receipt, notes }));
  return { ...(order as unknown as RazorpayOrder), simulated: false };
}

export async function fetchPayment(paymentId: string): Promise<RazorpayPayment | null> {
  const rzp = getClient();
  if (!rzp) return null;
  const payment = (await callRazorpay('Razorpay has no record of that payment', () => rzp.payments.fetch(paymentId))) as unknown as RazorpayPayment;
  return { ...payment, simulated: false };
}

/** Verify the checkout callback signature: HMAC(order_id|payment_id, key_secret). */
export function verifyCheckoutSignature(input: { orderId: string; paymentId: string; signature: string }): boolean {
  const expected = hmacSha256Hex(`${input.orderId}|${input.paymentId}`, RAZORPAY_KEY_SECRET);
  return safeEqual(expected, input.signature);
}

/** Verify a webhook delivery signature: HMAC(rawBody, webhookSecret). */
export function verifyWebhookSignature(rawBody: string, signature: string | undefined): boolean {
  if (!signature || !RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = hmacSha256Hex(rawBody, RAZORPAY_WEBHOOK_SECRET);
  return safeEqual(expected, signature);
}

export interface RefundResult {
  id: string;
  amount: number;
  status: string;
  simulated: boolean;
}

export async function createRefund(params: {
  paymentId: string;
  amountPaise?: number;
  notes?: Record<string, string>;
}): Promise<RefundResult> {
  const rzp = getClient();
  if (!rzp) {
    return {
      id: `rfnd_sim_${crypto.randomBytes(8).toString('hex')}`,
      amount: params.amountPaise ?? 0,
      status: 'processed',
      simulated: true,
    };
  }
  const payload: Record<string, unknown> = { notes: params.notes ?? {} };
  if (params.amountPaise) payload.amount = Math.round(params.amountPaise);
  const refund = (await callRazorpay('Razorpay has no record of that payment', () => rzp.payments.refund(params.paymentId, payload))) as unknown as RefundResult;
  return { ...refund, simulated: false };
}

/** Local signature generator used only in simulation mode so the verify step still checks a real HMAC. */
export function simulateCheckoutSignature(orderId: string, paymentId: string): string {
  return hmacSha256Hex(`${orderId}|${paymentId}`, RAZORPAY_KEY_SECRET || 'simulated-secret');
}

export function simulatePaymentId(orderId: string): string {
  return `pay_sim_${Buffer.from(orderId).toString('hex').slice(0, 24)}${newId('')}`.replace(/_+$/, '');
}