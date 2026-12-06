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
import { badRequest, newId, notFound, nowIso, ok } from '../../util';
import { logActivity } from '../../activity';
import { requireAuth } from '../../auth';
import { syncBookingToSheet } from '../../googleSheets';

export const adminOrdersRouter = Router();

async function findBooking(idOrReference: string): Promise<BookingRow | undefined> {
  const key = String(idOrReference ?? '').trim();
  const direct = await get<BookingRow>(
    `SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.id = ?`,
    [key],
  );
  return direct ?? (await getBookingByReference(key.toUpperCase()));
}

const PAYMENT_STATUSES = ['unpaid', 'pending', 'paid', 'partially_refunded', 'refunded', 'failed'];

function parseDateBoundary(raw: string, endOfDay: boolean): string {
  const iso = `${raw.trim()}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) throw badRequest(`Invalid date filter: ${raw}`);
  return parsed.toISOString();
}

interface ListQuery {
  status?: string;
  paymentStatus?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: string;
  limit?: string;
}

adminOrdersRouter.get('/', requireAuth, async (req, res, next) => {
  try {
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
      params.push(parseDateBoundary(query.from, false));
    }
    if (query.to) {
      where.push('b.created_at <= ?');
      params.push(parseDateBoundary(query.to, true));
    }
    if (query.q) {
      where.push("(LOWER(b.reference_number) LIKE LOWER(?) OR LOWER(c.name) LIKE LOWER(?) OR c.mobile LIKE ? OR LOWER(COALESCE(c.email, '')) LIKE LOWER(?))");
      const like = `%${query.q.trim()}%`;
      params.push(like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const totalRow = await get<{ n: number }>(
      `SELECT COUNT(*) AS n FROM bookings b JOIN customers c ON c.id = b.customer_id ${whereSql}`,
      params,
    );
    const total = Number(totalRow?.n ?? 0);

    const rows = await all<BookingRow>(
      `SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id ${whereSql}
     ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit],
    );

    const totals = await get<{ subtotal: number; total: number }>(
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
  } catch (error) {
    next(error);
  }
});

adminOrdersRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const booking = await findBooking(req.params.id);
    if (!booking) throw notFound('Booking not found');

    const customer = await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [booking.customer_id]);
    const customerStats = await get<{ count: number; lifetime: number | null }>(
      `SELECT COUNT(*) AS count, SUM(CASE WHEN payment_status IN ('paid','partially_refunded') THEN total ELSE 0 END) AS lifetime
       FROM bookings WHERE customer_id = ?`,
      [booking.customer_id],
    );
    const notes = await all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'booking' AND entity_id = ? ORDER BY created_at DESC", [booking.id]);
    const leads = await all<LeadRow>('SELECT * FROM leads WHERE won_booking_id = ?', [booking.id]);
    const lead = leads[0];
    const addresses = await all('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC', [booking.customer_id]);
    const paymentRows = await paymentsForBooking(booking.id);

    ok(res, {
      booking: bookingDTO(booking),
      customer: customer
        ? customerDTO(customer, {
            bookingsCount: Number(customerStats?.count ?? 0),
            lifetimeValuePaise: Number(customerStats?.lifetime ?? 0),
          })
        : null,
      payments: paymentRows.map(paymentDTO),
      notes: notes.map(noteDTO),
      lead: lead ? leadDTO(lead) : null,
      addresses,
    });
  } catch (error) {
    next(error);
  }
});

adminOrdersRouter.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const booking = await findBooking(req.params.id);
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

    if (req.body?.assignedTo === null || typeof req.body?.assignedTo === 'string') {
      const assignee = typeof req.body.assignedTo === 'string' ? req.body.assignedTo.trim() || null : null;
      if (assignee) {
        const user = await get('SELECT id FROM users WHERE id = ?', [assignee]);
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

    await run(`UPDATE bookings SET ${updates.join(', ')}, updated_at = ? WHERE id = ?`, [...values, now, booking.id]);

    if (Object.keys(meta).length) {
      await logActivity({
        actor: req.user,
        entityType: 'booking',
        entityId: booking.id,
        action: 'booking_updated',
        meta: { reference: booking.reference_number, ...meta },
      });
    }

    const refreshed = await get<BookingRow>(
      `SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.id = ?`,
      [booking.id],
    );
    await syncBookingToSheet(booking.id);
    ok(res, { booking: refreshed ? bookingDTO(refreshed) : null });
  } catch (error) {
    next(error);
  }
});

adminOrdersRouter.post('/:id/notes', requireAuth, async (req, res, next) => {
  try {
    const body = String(req.body?.body ?? '').trim();
    if (!body) throw badRequest('Note body is required');
    const booking = (await get<BookingRow>('SELECT id FROM bookings WHERE id = ?', [req.params.id])) ?? (await findBooking(req.params.id));
    if (!booking) throw notFound('Booking not found');

    await run('INSERT INTO notes (id, entity_type, entity_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      newId('note'),
      'booking',
      booking.id,
      req.user?.id ?? null,
      req.user?.name ?? 'System',
      body,
      nowIso(),
    ]);

    await logActivity({ actor: req.user, entityType: 'booking', entityId: booking.id, action: 'booking_note_added' });
    const notes = await all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'booking' AND entity_id = ? ORDER BY created_at DESC", [booking.id]);
    ok(res, { notes: notes.map(noteDTO) });
  } catch (error) {
    next(error);
  }
});