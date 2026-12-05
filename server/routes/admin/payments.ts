import { Router } from 'express';
import { all, get } from '../../db';
import type { BookingRow, PaymentRow } from '../../dto';
import { bookingDTO, paymentDTO } from '../../dto';
import { applyRefund, paymentsForBooking } from '../../paymentService';
import { createRefund, paymentMode } from '../../razorpay';
import { badRequest, notFound, ok } from '../../util';
import { logActivity } from '../../activity';
import { requireAuth, requireRole } from '../../auth';

export const adminPaymentsRouter = Router();

adminPaymentsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const { status, q, page: rawPage, limit: rawLimit } = req.query as Record<string, string>;
    const page = Math.max(1, Number(rawPage ?? 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(rawLimit ?? 25) || 25));

    const where: string[] = [];
    const params: (string | number)[] = [];

    if (status && status !== 'all') {
      where.push('p.status = ?');
      params.push(status);
    }
    if (q) {
      where.push("(LOWER(COALESCE(p.razorpay_payment_id, '')) LIKE LOWER(?) OR LOWER(COALESCE(p.razorpay_order_id, '')) LIKE LOWER(?) OR LOWER(b.reference_number) LIKE LOWER(?) OR LOWER(c.name) LIKE LOWER(?))");
      const like = `%${q.trim()}%`;
      params.push(like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const totalRow = await get<{ n: number }>(
      `SELECT COUNT(*) AS n FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN customers c ON c.id = b.customer_id ${whereSql}`,
      params,
    );
    const total = Number(totalRow?.n ?? 0);

    const rows = await all<PaymentRow>(
      `SELECT p.*, b.reference_number, c.name AS customer_name
     FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN customers c ON c.id = b.customer_id
     ${whereSql} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit],
    );

    const totals = await get<{ captured: number; refunded: number }>(
      `SELECT COALESCE(SUM(CASE WHEN p.status IN ('captured','refunded','partially_refunded') THEN p.amount ELSE 0 END),0) AS captured,
            COALESCE(SUM(p.refund_amount),0) AS refunded
     FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN customers c ON c.id = b.customer_id ${whereSql}`,
      params,
    );

    ok(res, {
      payments: rows.map(paymentDTO),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
      totals: { capturedPaise: Number(totals?.captured ?? 0), refundedPaise: Number(totals?.refunded ?? 0) },
      mode: paymentMode(),
    });
  } catch (error) {
    next(error);
  }
});

adminPaymentsRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const payment = await get<PaymentRow>(
      `SELECT p.*, b.reference_number, c.name AS customer_name
       FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN customers c ON c.id = b.customer_id
       WHERE p.id = ?`,
      [req.params.id],
    );
    if (!payment) throw notFound('Payment not found');
    const booking = await get<BookingRow>('SELECT * FROM bookings WHERE id = ?', [payment.booking_id]);
    const trail = await paymentsForBooking(payment.booking_id);
    ok(res, { payment: paymentDTO(payment), booking: booking ? bookingDTO(booking) : null, trail: trail.map(paymentDTO) });
  } catch (error) {
    next(error);
  }
});

/** Full or partial refund. Managers and above only. */
adminPaymentsRouter.post('/:id/refund', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    const payment = await get<PaymentRow>('SELECT * FROM payments WHERE id = ?', [req.params.id]);
    if (!payment) throw notFound('Payment not found');
    if (payment.status !== 'captured' && payment.status !== 'partially_refunded') {
      throw badRequest('Only captured payments can be refunded');
    }

    const remaining = payment.amount - payment.refund_amount;
    const requested = req.body?.amountPaise === undefined ? remaining : Math.round(Number(req.body.amountPaise));
    if (!Number.isFinite(requested) || requested <= 0 || requested > remaining) {
      throw badRequest(`Refund amount must be between 1 and ${remaining} paise`);
    }
    if (!payment.razorpay_payment_id) throw badRequest('This payment has no Razorpay payment id (simulated session)');

    const result = await createRefund({
      paymentId: payment.razorpay_payment_id,
      amountPaise: requested,
      notes: { reason: String(req.body?.reason ?? 'Refunded from admin panel'), actor: req.user?.email ?? 'system' },
    });

    const updated = await applyRefund(payment, requested, result.id, result.simulated);
    await logActivity({
      actor: req.user,
      entityType: 'payment',
      entityId: payment.id,
      action: 'refund_issued',
      meta: { amountPaise: requested, refundId: result.id, simulated: result.simulated },
    });

    ok(res, { payment: paymentDTO(updated), refund: { id: result.id, amountPaise: requested, status: result.status } });
  } catch (error) {
    next(error);
  }
});
