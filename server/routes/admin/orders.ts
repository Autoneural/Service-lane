import { Router } from 'express';
import { all, get, run } from '../../db';
import type { BookingRow, CustomerRow, LeadRow, NoteRow } from '../../dto';
import {
  BOOKING_SELECT,
  BOOKING_STATUSES,
  bookingDTO,
  customerDTO,
  getBookingByReference,
  leadDTO,
  noteDTO,
  paymentDTO,
} from '../../dto';
import { paymentsForBooking } from '../../paymentService';
import { badRequest, notFound, ok, nowIso } from '../../util';
import { logActivity } from '../../activity';
import { requireAuth } from '../../auth';

export const adminOrdersRouter = Router();

/** Admin routes are reached with either the internal id or the customer-facing reference. */
function findBooking(idOrReference: string): BookingRow | undefined {
  const key = String(idOrReference ?? '').trim();
  const direct = get<BookingRow>(
    `SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.id = ?`,
    [key],
  );
  return direct ?? getBookingByReference(key.toUpperCase());
}

const PAYMENT_STATUSES = ['unpaid', 'pending', 'paid', 'partially_refunded', 'refunded', 'failed'];

interface ListQuery {
  status?: string;
  paymentStatus?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: string;
  limit?: string;
}

adminOrdersRouter.get('/', requireAuth, (req, res) => {
  const query = req.query as ListQuery;
  const page = Math.max(1, Number(query.page ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 25) || 25));

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (query.status && query.status !== 'all') {
    where.push('b.status = ?');
    params.push(query.status);
  }
  if (query.paymentStatus && query.paymentStatus !== 'all') {
    where.push('b.payment_status = ?');
    params.push(query.paymentStatus);
  }
  if (query.from) {
    where.push('b.created_at >= ?');
    params.push(new Date(`${query.from}T00:00:00.000Z`).toISOString());
  }
  if (query.to) {
    where.push('b.created_at <= ?');
    params.push(new Date(`${query.to}T23:59:59.999Z`).toISOString());
  }
  if (query.q) {
    where.push('(b.reference_number LIKE ? OR c.name LIKE ? OR c.mobile LIKE ? OR c.email LIKE ?)');
    const like = `%${query.q}%`;
    params.push(like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = Number(
    get<{ n: number }>(`SELECT COUNT(*) AS n FROM bookings b JOIN customers c ON c.id = b.customer_id ${whereSql}`, params)?.n ?? 0,
  );

  const rows = all<BookingRow>(
    `SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id ${whereSql}
     ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );

  const totals = get<{ subtotal: number; total: number }>(
    `SELECT COALESCE(SUM(b.subtotal),0) AS subtotal, COALESCE(SUM(b.total),0) AS total
     FROM bookings b JOIN customers c ON c.id = b.customer_id ${whereSql}`,
    params,
  );

  ok(res, {
    bookings: rows.map(bookingDTO),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    totals: { subtotalPaise: Number(totals?.subtotal ?? 0), totalPaise: Number(totals?.total ?? 0) },
    statuses: BOOKING_STATUSES,
  });
});

adminOrdersRouter.get('/:id', requireAuth, (req, res) => {
  const booking = findBooking(req.params.id);
  if (!booking) throw notFound('Booking not found');

  const customer = get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [booking.customer_id]);
  const notes = all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'booking' AND entity_id = ? ORDER BY created_at DESC", [booking.id]);
  const lead = all<LeadRow>('SELECT * FROM leads WHERE won_booking_id = ?', [booking.id])[0];
  const addresses = all('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC', [booking.customer_id]);

  ok(res, {
    booking: bookingDTO(booking),
    customer: customer ? customerDTO(customer) : null,
    payments: paymentsForBooking(booking.id).map(paymentDTO),
    notes: notes.map(noteDTO),
    lead: lead ? leadDTO(lead) : null,
    addresses,
  });
});

adminOrdersRouter.patch('/:id', requireAuth, (req, res, next) => {
  try {
    const booking = findBooking(req.params.id);
    if (!booking) throw notFound('Booking not found');

    const updates: string[] = [];
    const values: (string | number | null)[] = [];
    const now = nowIso();
    const meta: Record<string, unknown> = {};

    if (typeof req.body?.status === 'string') {
      const status = req.body.status;
      if (!BOOKING_STATUSES.includes(status)) throw badRequest('Unknown booking status');
      if (status !== booking.status) {
        updates.push('status = ?');
        values.push(status);
        if (status === 'confirmed') {
          updates.push('confirmed_at = COALESCE(confirmed_at, ?)');
          values.push(now);
        }
        if (status === 'completed') {
          updates.push('completed_at = COALESCE(completed_at, ?)');
          values.push(now);
        }
        if (status === 'cancelled') {
          updates.push('cancelled_at = COALESCE(cancelled_at, ?)');
          values.push(now);
        }
        meta.status = `${booking.status} → ${status}`;
      }
    }

    if (typeof req.body?.paymentStatus === 'string') {
      const paymentStatus = req.body.paymentStatus;
      if (!PAYMENT_STATUSES.includes(paymentStatus)) throw badRequest('Unknown payment status');
      if (paymentStatus !== booking.payment_status) {
        updates.push('payment_status = ?');
        values.push(paymentStatus);
        meta.paymentStatus = `${booking.payment_status} → ${paymentStatus}`;
      }
    }

    if (typeof req.body?.assignedTo === 'string') {
      const assignee = req.body.assignedTo || null;
      if (assignee) {
        const user = get('SELECT id FROM users WHERE id = ?', [assignee]);
        if (!user) throw badRequest('Assignee not found');
      }
      if (assignee !== booking.assigned_to) {
        updates.push('assigned_to = ?');
        values.push(assignee);
        meta.assignedTo = assignee;
      }
    }

    if (typeof req.body?.notes === 'string') {
      updates.push('notes = ?');
      values.push(req.body.notes);
    }

    if (!updates.length) throw badRequest('Nothing to update');

    run(`UPDATE bookings SET ${updates.join(', ')}, updated_at = ? WHERE id = ?`, [...values, now, booking.id]);

    if (Object.keys(meta).length) {
      logActivity({
        actor: req.user,
        entityType: 'booking',
        entityId: booking.id,
        action: 'booking_updated',
        meta: { reference: booking.reference_number, ...meta },
      });
    }

    const refreshed = get<BookingRow>(
      `SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.id = ?`,
      [booking.id],
    );
    ok(res, { booking: refreshed ? bookingDTO(refreshed) : null });
  } catch (error) {
    next(error);
  }
});

adminOrdersRouter.post('/:id/notes', requireAuth, (req, res, next) => {
  try {
    const body = String(req.body?.body ?? '').trim();
    if (!body) throw badRequest('Note body is required');
    const booking = get<BookingRow>('SELECT id FROM bookings WHERE id = ?', [req.params.id]) ?? findBooking(req.params.id);
    if (!booking) throw notFound('Booking not found');

    run('INSERT INTO notes (id, entity_type, entity_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      `note_${Date.now()}${Math.random().toString(36).slice(2, 8)}`,
      'booking',
      booking.id,
      req.user?.id ?? null,
      req.user?.name ?? 'System',
      body,
      nowIso(),
    ]);

    logActivity({ actor: req.user, entityType: 'booking', entityId: booking.id, action: 'booking_note_added' });
    const notes = all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'booking' AND entity_id = ? ORDER BY created_at DESC", [booking.id]);
    ok(res, { notes: notes.map(noteDTO) });
  } catch (error) {
    next(error);
  }
});