import { Router } from 'express';
import type { CartItem, LocationSelection, PaymentMethod } from '../../src/types';
import { findService } from '../catalog';
import { all, get, run } from '../db';
import { bookingDTO, getBookingByReference, paymentDTO, type CustomerRow, type PaymentRow } from '../dto';
import { createPayment } from '../paymentService';
import { onlinePaymentsEnabled, taxPercent } from '../settings';
import { createOrder, paymentMode } from '../razorpay';
import { RAZORPAY_KEY_ID } from '../env';
import { badRequest, created, formatINR, newId, notFound, ok, toPaise, toRupees, uniqueReference, nowIso } from '../util';
import { logActivity } from '../activity';
import { syncBookingToSheet } from '../googleSheets';

export const bookingsRouter = Router();

interface CartInput {
  serviceSlug: string;
  quantity?: number;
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
}

interface CreateBookingBody {
  customer: {
    name: string;
    mobile: string;
    email?: string;
    city: string;
    locality?: string;
    pinCode?: string;
    addressLine?: string;
  };
  items: CartInput[];
  paymentMethod?: PaymentMethod;
  notes?: string;
  location?: LocationSelection;
}

const PAYMENT_METHODS = ['upi', 'card', 'netbanking', 'wallet', 'emi', 'cash_after_service'] as const;

function parsePaymentMethod(input: unknown): PaymentMethod {
  if (input === undefined || input === null) return 'upi';
  const method = String(input);
  if (!PAYMENT_METHODS.includes(method as PaymentMethod)) {
    throw badRequest(`Unsupported payment method: ${method}`);
  }
  return method as PaymentMethod;
}

function normaliseMobile(mobile: unknown): string {
  if (mobile === undefined || mobile === null) return '';
  return String(mobile).replace(/\D/g, '').slice(-10);
}

function nonEmpty(value: unknown): string | null {
  const s = String(value ?? '').trim();
  return s ? s : null;
}

async function upsertCustomer(input: CreateBookingBody['customer']): Promise<CustomerRow> {
  const mobile = normaliseMobile(input.mobile);
  if (mobile.length !== 10) throw badRequest('A valid 10-digit mobile number is required');

  const existing = await get<CustomerRow>('SELECT * FROM customers WHERE mobile = ?', [mobile]);
  const now = nowIso();
  const email = nonEmpty(input.email);
  const city = nonEmpty(input.city);
  const locality = nonEmpty(input.locality);
  const pinCode = nonEmpty(input.pinCode);
  const addressLine = nonEmpty(input.addressLine);

  if (existing) {
    await run(
      `UPDATE customers SET name = ?, email = COALESCE(?, email), city = COALESCE(?, city), locality = COALESCE(?, locality),
       pin_code = COALESCE(?, pin_code), address_line = COALESCE(?, address_line), updated_at = ? WHERE id = ?`,
      [
        input.name.trim(),
        email,
        city,
        locality,
        pinCode,
        addressLine,
        now,
        existing.id,
      ],
    );
    return (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [existing.id])) as CustomerRow;
  }

  const id = newId('cus');
  await run(
    `INSERT INTO customers (id, name, email, mobile, city, locality, pin_code, address_line, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.name.trim(), email, mobile, city, locality, pinCode, addressLine, now, now],
  );
  return (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [id])) as CustomerRow;
}

/** Rebuild cart lines from the server-side catalogue so prices cannot be tampered with. */
function buildItems(body: CreateBookingBody): CartItem[] {
  if (!Array.isArray(body.items) || body.items.length === 0) throw badRequest('Add at least one service to the booking');
  if (body.items.length > 25) throw badRequest('A booking can contain at most 25 services');

  return body.items.map((input) => {
    const service = findService(String(input?.serviceSlug ?? ''));
    if (!service) throw badRequest(`Unknown service: ${String(input?.serviceSlug ?? '')}`);
    if (!service.isActive) throw badRequest(`${service.name} is currently unavailable`);

    const quantity = Math.min(Math.max(Math.round(Number(input.quantity ?? 1)) || 1, 1), 99);
    const quoted = service.bookingModel === 'quote';
    const price = quoted ? null : service.effectivePricePaise;

    const location: LocationSelection =
      body.location ?? {
        city: body.customer.city,
        locality: body.customer.locality ?? '',
        pinCode: body.customer.pinCode ?? '',
        addressLine: body.customer.addressLine ?? '',
        label: 'Booking location',
      };

    return {
      cartItemId: newId('ci'),
      serviceId: service.id,
      serviceSlug: service.slug,
      serviceName: service.name,
      categorySlug: service.categorySlug,
      subcategoryName: service.subcategoryName,
      bookingModel: service.bookingModel,
      quantity,
      demoPrice: price === null ? undefined : toRupees(price),
      priceLabel: price === null ? 'Custom quotation after assessment' : `${formatINR(price)}${service.bookingModel === 'diagnostic' ? ' inspection fee' : ''}`,
      preferredDate: input.preferredDate ?? '',
      preferredSlot: input.preferredSlot ?? '',
      location,
      packageVariant: input.packageVariant,
      issueType: input.issueType,
      issueDescription: input.issueDescription,
      durationHours: input.durationHours,
      visitsCount: input.visitsCount ? Math.min(Math.max(Math.round(Number(input.visitsCount)) || 1, 1), 52) : undefined,
      scheduleFrequency: input.scheduleFrequency,
      paintBrand: input.paintBrand,
      notes: input.notes,
    } satisfies CartItem;
  });
}

function computeTotals(items: CartItem[]) {
  let subtotal = 0;
  let hasUnpriced = false;
  for (const item of items) {
    if (item.demoPrice === undefined || item.bookingModel === 'quote') {
      hasUnpriced = true;
      continue;
    }
    const visits = item.bookingModel === 'subscription' && item.visitsCount ? item.visitsCount : 1;
    subtotal += toPaise(item.demoPrice) * item.quantity * visits;
  }
  const tax = Math.round((subtotal * taxPercent()) / 100);
  return { subtotal, tax, discount: 0, total: subtotal + tax, hasUnpriced };
}

/**
 * Create a booking.
 * - Quote/unpriced lines -> pending_review, routed to the admin CRM queue.
 * - Fully priced + online payment -> a Razorpay order is created and returned.
 * - Cash after service -> request_submitted with no payment step.
 */
bookingsRouter.post('/', async (req, res, next) => {
  try {
    const body = req.body as CreateBookingBody;
    if (!body.customer?.name || String(body.customer.name).trim().length < 2) {
      throw badRequest('Customer name is required');
    }
    if (String(body.customer.name).trim().length > 120) throw badRequest('Customer name is too long');
    if (!body.customer?.city) throw badRequest('City is required');

    const pinCode = String(body.location?.pinCode ?? body.customer.pinCode ?? '').trim();
    if (!/^\d{6}$/.test(pinCode)) throw badRequest('A valid 6-digit PIN code is required');

    const email = String(body.customer.email ?? '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw badRequest('A valid email address is required');

    if (body.notes && String(body.notes).length > 2000) {
      throw badRequest('Booking notes must be under 2000 characters');
    }

    const customer = await upsertCustomer(body.customer);
    const items = buildItems(body);
    const { subtotal, tax, discount, total, hasUnpriced } = computeTotals(items);

    const paymentMethod = parsePaymentMethod(body.paymentMethod);
    const wantsOnline = paymentMethod !== 'cash_after_service' && onlinePaymentsEnabled();
    const payable = wantsOnline && total > 0 && !hasUnpriced;

    const id = newId('bkg');
    const ref = await uniqueReference('BK', async (candidate) => (await get('SELECT id FROM bookings WHERE reference_number = ?', [candidate])) !== undefined);
    const now = nowIso();

    await run(
      `INSERT INTO bookings (id, reference_number, customer_id, status, payment_status, payment_method, items_json,
        subtotal, tax, discount, total, has_unpriced_items, address_json, notes, source, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'web', ?, ?)`,
      [
        id,
        ref,
        customer.id,
        hasUnpriced ? 'pending_review' : 'request_submitted',
        payable ? 'pending' : 'unpaid',
        paymentMethod,
        JSON.stringify(items),
        subtotal,
        tax,
        discount,
        total,
        hasUnpriced ? 1 : 0,
        JSON.stringify({
          city: body.location?.city ?? body.customer.city,
          locality: body.location?.locality ?? body.customer.locality ?? '',
          pinCode: body.location?.pinCode ?? body.customer.pinCode ?? '',
          addressLine: body.location?.addressLine ?? body.customer.addressLine ?? '',
          label: body.location?.label ?? 'Booking location',
        } satisfies LocationSelection),
        body.notes?.trim() ?? null,
        now,
        now,
      ],
    );

    let order = null;
    if (payable) {
      try {
        order = await createOrder({ amountPaise: total, receipt: ref, notes: { bookingId: id, reference: ref } });
        await createPayment({ bookingId: id, orderId: order.id, amountPaise: total, simulated: order.simulated });
        await run('UPDATE bookings SET razorpay_order_id = ?, updated_at = ? WHERE id = ?', [order.id, now, id]);
      } catch (orderError) {
        await run("UPDATE bookings SET status = 'cancelled', payment_status = 'failed', cancelled_at = ?, updated_at = ? WHERE id = ?", [now, now, id]);
        throw orderError;
      }
    }

    await logActivity({
      entityType: 'booking',
      entityId: id,
      action: 'booking_created',
      meta: { reference: ref, total, hasUnpriced, paymentMethod, mode: order ? paymentMode() : 'none' },
    });

    const booking = bookingDTO(await getBookingByReference(ref) as Parameters<typeof bookingDTO>[0]);

    await syncBookingToSheet(id);

    created(res, {
      booking,
      order: order ? { id: order.id, amountPaise: order.amount, currency: order.currency, receipt: order.receipt, simulated: order.simulated } : null,
      keyId: payable ? RAZORPAY_KEY_ID : null,
      paymentMode: paymentMode(),
      requiresPayment: Boolean(order),
    });
  } catch (error) {
    next(error);
  }
});

/** Public order tracking: reference number + mobile. */
bookingsRouter.get('/track', async (req, res, next) => {
  try {
    const ref = String(req.query.reference ?? '').trim().toUpperCase();
    const mobile = normaliseMobile(String(req.query.mobile ?? ''));
    if (!ref || mobile.length !== 10) throw badRequest('Reference number and 10-digit mobile are required');

    const booking = await getBookingByReference(ref);
    if (!booking || booking.customer_mobile !== mobile) throw notFound('No booking found for that reference and mobile');

    const payments = await all<PaymentRow>('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC', [booking.id]);
    ok(res, { booking: bookingDTO(booking), payments: payments.map(paymentDTO) });
  } catch (error) {
    next(error);
  }
});

/** Customer cancellation, verified with the booking reference + mobile. */
bookingsRouter.post('/:reference/cancel', async (req, res, next) => {
  try {
    const ref = String(req.params.reference).toUpperCase();
    const mobile = normaliseMobile(String(req.body?.mobile ?? ''));
    if (mobile.length !== 10) throw badRequest('A 10-digit mobile number is required');

    const booking = await getBookingByReference(ref);
    if (!booking || booking.customer_mobile !== mobile) throw notFound('No booking found for that reference and mobile');
    if (booking.status === 'cancelled') throw badRequest('This booking is already cancelled');
    if (booking.status === 'completed') throw badRequest('A completed booking cannot be cancelled');
    if (booking.payment_status === 'paid') throw badRequest('Paid bookings are cancelled by our team — call support for a refund');

    const now = nowIso();
    await run("UPDATE bookings SET status = 'cancelled', cancelled_at = ?, updated_at = ? WHERE id = ?", [now, now, booking.id]);
    await logActivity({
      entityType: 'booking',
      entityId: booking.id,
      action: 'booking_cancelled',
      meta: { reference: booking.reference_number, by: 'customer' },
    });

    const refreshed = await getBookingByReference(ref);
    await syncBookingToSheet(booking.id);
    ok(res, { booking: refreshed ? bookingDTO(refreshed) : null });
  } catch (error) {
    next(error);
  }
});

