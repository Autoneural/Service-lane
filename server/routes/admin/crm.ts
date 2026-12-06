import { Router } from 'express';
import { all, get, run } from '../../db';
import type { BookingRow, CustomerRow, LeadRow, NoteRow, PaymentRow, TaskRow } from '../../dto';
import { BOOKING_SELECT, bookingDTO, customerDTO, leadDTO, noteDTO, paymentDTO, taskDTO, LEAD_STAGES } from '../../dto';
import { syncLeadToSheet } from '../../googleSheets';
import { badRequest, notFound, ok, toPaise, nowIso, newId } from '../../util';
import { logActivity } from '../../activity';
import { requireAuth } from '../../auth';

export const adminCrmRouter = Router();

const NOTE_ENTITIES = ['lead', 'customer', 'booking'] as const;

adminCrmRouter.get('/leads', requireAuth, async (req, res, next) => {
  try {
    const { stage, type, q, assignedTo, page: rawPage, limit: rawLimit } = req.query as Record<string, string>;
    const page = Math.max(1, Number(rawPage ?? 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(rawLimit ?? 50) || 50));

    const where: string[] = [];
    const params: (string | number)[] = [];

    if (stage && stage !== 'all') {
      where.push('l.stage = ?');
      params.push(stage);
    }
    if (type && type !== 'all') {
      where.push('l.type = ?');
      params.push(type);
    }
    if (assignedTo && assignedTo !== 'all') {
      where.push('l.assigned_to = ?');
      params.push(assignedTo);
    }
    if (q) {
      where.push("(LOWER(l.reference_number) LIKE LOWER(?) OR LOWER(COALESCE(l.name, '')) LIKE LOWER(?) OR COALESCE(l.mobile, '') LIKE ? OR LOWER(COALESCE(l.email, '')) LIKE LOWER(?))");
      const like = `%${q.trim()}%`;
      params.push(like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const totalRow = await get<{ n: number }>(`SELECT COUNT(*) AS n FROM leads l ${whereSql}`, params);
    const total = Number(totalRow?.n ?? 0);

    const rows = await all<LeadRow>(
      `SELECT l.*, u.name AS assignee_name,
            (SELECT COUNT(*) FROM notes n WHERE n.entity_type = 'lead' AND n.entity_id = l.id) AS notes_count
     FROM leads l LEFT JOIN users u ON u.id = l.assigned_to
     ${whereSql}
     ORDER BY l.updated_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit],
    );

    const pipeline = await all<{ stage: string; n: number; value: number | null }>(
      'SELECT stage, COUNT(*) AS n, SUM(value_estimate) AS value FROM leads GROUP BY stage',
    );

    ok(res, {
      leads: rows.map(leadDTO),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
      stages: LEAD_STAGES,
      pipeline: pipeline.map((row) => ({ stage: row.stage, count: Number(row.n), valuePaise: Number(row.value ?? 0) })),
    });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.get('/leads/:id', requireAuth, async (req, res, next) => {
  try {
    const lead = await get<LeadRow>('SELECT l.*, u.name AS assignee_name FROM leads l LEFT JOIN users u ON u.id = l.assigned_to WHERE l.id = ?', [req.params.id]);
    if (!lead) throw notFound('Lead not found');

    const notes = await all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'lead' AND entity_id = ? ORDER BY created_at DESC", [lead.id]);
    const tasks = await all<TaskRow>("SELECT * FROM tasks WHERE entity_type = 'lead' AND entity_id = ? ORDER BY status ASC, created_at DESC", [lead.id]);
    const customer = lead.customer_id ? await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [lead.customer_id]) : undefined;
    const bookings = lead.customer_id
      ? await all<BookingRow>(`SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.customer_id = ? ORDER BY b.created_at DESC LIMIT 10`, [lead.customer_id])
      : [];

    ok(res, {
      lead: leadDTO(lead),
      notes: notes.map(noteDTO),
      tasks: tasks.map(taskDTO),
      customer: customer ? customerDTO(customer) : null,
      relatedBookings: bookings.map(bookingDTO),
    });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.patch('/leads/:id', requireAuth, async (req, res, next) => {
  try {
    const lead = await get<LeadRow>('SELECT * FROM leads WHERE id = ?', [req.params.id]);
    if (!lead) throw notFound('Lead not found');

    const updates: string[] = [];
    const values: (string | number | null)[] = [];
    const now = nowIso();
    const meta: Record<string, unknown> = {};

    if (typeof req.body?.stage === 'string') {
      const stage = req.body.stage;
      if (!LEAD_STAGES.includes(stage)) throw badRequest('Unknown lead stage');
      if (stage !== lead.stage) {
        updates.push('stage = ?');
        values.push(stage);
        meta.stage = `${lead.stage} → ${stage}`;
      }
    }
    if (req.body?.assignedTo === null || typeof req.body?.assignedTo === 'string') {
      const assignee = typeof req.body.assignedTo === 'string' ? req.body.assignedTo.trim() || null : null;
      if (assignee) {
        const user = await get('SELECT id FROM users WHERE id = ?', [assignee]);
        if (!user) throw badRequest('Assignee not found');
      }
      if (assignee !== lead.assigned_to) {
        updates.push('assigned_to = ?');
        values.push(assignee);
        meta.assignedTo = assignee;
      }
    }
    if (typeof req.body?.valueEstimatePaise === 'number') {
      updates.push('value_estimate = ?');
      values.push(Math.max(0, Math.round(req.body.valueEstimatePaise)));
      meta.value = req.body.valueEstimatePaise;
    }
    if (req.body?.valueEstimateRupees !== undefined) {
      updates.push('value_estimate = ?');
      values.push(toPaise(Number(req.body.valueEstimateRupees) || 0));
      meta.value = toPaise(Number(req.body.valueEstimateRupees) || 0);
    }
    if (typeof req.body?.lostReason === 'string') {
      updates.push('lost_reason = ?');
      values.push(req.body.lostReason || null);
    }

    if (!updates.length) throw badRequest('Nothing to update');

    await run(`UPDATE leads SET ${updates.join(', ')}, updated_at = ? WHERE id = ?`, [...values, now, lead.id]);

    if (req.body?.stage === 'won') {
      await run('UPDATE leads SET won_booking_id = COALESCE(won_booking_id, ?) WHERE id = ?', [req.body?.bookingId ?? null, lead.id]);
    }

    await syncLeadToSheet(lead.id);

    await logActivity({
      actor: req.user,
      entityType: 'lead',
      entityId: lead.id,
      action: 'lead_updated',
      meta: { reference: lead.reference_number, ...meta },
    });

    const refreshed = await get<LeadRow>('SELECT l.*, u.name AS assignee_name FROM leads l LEFT JOIN users u ON u.id = l.assigned_to WHERE l.id = ?', [lead.id]);
    ok(res, { lead: refreshed ? leadDTO(refreshed) : null });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.post('/leads/:id/notes', requireAuth, async (req, res, next) => {
  try {
    const body = String(req.body?.body ?? '').trim();
    if (!body) throw badRequest('Note body is required');
    const lead = await get<LeadRow>('SELECT id FROM leads WHERE id = ?', [req.params.id]);
    if (!lead) throw notFound('Lead not found');

    await run('INSERT INTO notes (id, entity_type, entity_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      newId('note'),
      'lead',
      lead.id,
      req.user?.id ?? null,
      req.user?.name ?? 'System',
      body,
      nowIso(),
    ]);

    await logActivity({ actor: req.user, entityType: 'lead', entityId: lead.id, action: 'lead_note_added' });
    const notes = await all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'lead' AND entity_id = ? ORDER BY created_at DESC", [lead.id]);
    ok(res, { notes: notes.map(noteDTO) });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.get('/tasks', requireAuth, async (req, res, next) => {
  try {
    const { status, assignedTo } = req.query as Record<string, string>;
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (status && status !== 'all') {
      where.push('t.status = ?');
      params.push(status);
    }
    if (assignedTo && assignedTo !== 'all') {
      where.push('t.assigned_to = ?');
      params.push(assignedTo);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await all<TaskRow>(
      `SELECT t.*, u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id = t.assigned_to ${whereSql}
     ORDER BY CASE WHEN t.status = 'open' THEN 0 ELSE 1 END, COALESCE(t.due_date, '9999-12-31') ASC, t.created_at DESC`,
      params,
    );
    ok(res, { tasks: rows.map(taskDTO) });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.post('/tasks', requireAuth, async (req, res, next) => {
  try {
    const title = String(req.body?.title ?? '').trim();
    if (!title) throw badRequest('Task title is required');
    const entityType = String(req.body?.entityType ?? '');
    if (entityType && !NOTE_ENTITIES.includes(entityType as (typeof NOTE_ENTITIES)[number])) throw badRequest('Invalid entity type');

    const id = newId('tsk');
    await run(
      `INSERT INTO tasks (id, title, description, entity_type, entity_id, assigned_to, due_date, priority, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
      [
        id,
        title,
        String(req.body?.description ?? '') || null,
        entityType || null,
        String(req.body?.entityId ?? '') || null,
        String(req.body?.assignedTo ?? '') || null,
        String(req.body?.dueDate ?? '') || null,
        ['low', 'normal', 'high', 'urgent'].includes(String(req.body?.priority)) ? String(req.body.priority) : 'normal',
        nowIso(),
      ],
    );
    await logActivity({ actor: req.user, entityType: 'task', entityId: id, action: 'task_created', meta: { title } });
    const row = await get<TaskRow>('SELECT t.*, u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id = t.assigned_to WHERE t.id = ?', [id]);
    ok(res, { task: row ? taskDTO(row) : null });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.patch('/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const task = await get<TaskRow>('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) throw notFound('Task not found');

    const updates: string[] = [];
    const values: (string | number | null)[] = [];
    const now = nowIso();

    if (typeof req.body?.status === 'string') {
      if (!['open', 'done'].includes(req.body.status)) throw badRequest('Invalid task status');
      updates.push('status = ?');
      values.push(req.body.status);
      updates.push('completed_at = ?');
      values.push(req.body.status === 'done' ? now : null);
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      updates.push('title = ?');
      values.push(req.body.title.trim());
    }
    if (typeof req.body?.dueDate === 'string') {
      updates.push('due_date = ?');
      values.push(req.body.dueDate || null);
    }
    if (typeof req.body?.priority === 'string') {
      if (!['low', 'normal', 'high', 'urgent'].includes(req.body.priority)) throw badRequest('Invalid priority');
      updates.push('priority = ?');
      values.push(req.body.priority);
    }
    if (req.body?.assignedTo === null || typeof req.body?.assignedTo === 'string') {
      updates.push('assigned_to = ?');
      values.push(typeof req.body.assignedTo === 'string' ? req.body.assignedTo.trim() || null : null);
    }

    if (!updates.length) throw badRequest('Nothing to update');
    await run(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, [...values, task.id]);
    await logActivity({ actor: req.user, entityType: 'task', entityId: task.id, action: 'task_updated' });
    const row = await get<TaskRow>('SELECT t.*, u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id = t.assigned_to WHERE t.id = ?', [task.id]);
    ok(res, { task: row ? taskDTO(row) : null });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.delete('/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const task = await get<TaskRow>('SELECT id FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) throw notFound('Task not found');
    await run('DELETE FROM tasks WHERE id = ?', [task.id]);
    await logActivity({ actor: req.user, entityType: 'task', entityId: task.id, action: 'task_deleted' });
    ok(res, { deleted: true });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.get('/customers', requireAuth, async (req, res, next) => {
  try {
    const { q, page: rawPage, limit: rawLimit } = req.query as Record<string, string>;
    const page = Math.max(1, Number(rawPage ?? 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(rawLimit ?? 25) || 25));

    const where: string[] = [];
    const params: (string | number)[] = [];
    if (q) {
      where.push("(LOWER(c.name) LIKE LOWER(?) OR c.mobile LIKE ? OR LOWER(COALESCE(c.email, '')) LIKE LOWER(?) OR LOWER(COALESCE(c.city, '')) LIKE LOWER(?))");
      const like = `%${q.trim()}%`;
      params.push(like, like, like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const totalRow = await get<{ n: number }>(`SELECT COUNT(*) AS n FROM customers c ${whereSql}`, params);
    const total = Number(totalRow?.n ?? 0);

    const rows = await all<CustomerRow & { bookings_count: number; lifetime: number | null }>(
      `SELECT c.*,
            (SELECT COUNT(*) FROM bookings b WHERE b.customer_id = c.id) AS bookings_count,
            (SELECT SUM(b.total) FROM bookings b WHERE b.customer_id = c.id AND b.payment_status IN ('paid','partially_refunded')) AS lifetime
     FROM customers c ${whereSql}
     ORDER BY c.updated_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit],
    );

    ok(res, {
      customers: rows.map((row) => customerDTO(row, { bookingsCount: Number(row.bookings_count ?? 0), lifetimeValuePaise: Number(row.lifetime ?? 0) })),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.get('/customers/:id', requireAuth, async (req, res, next) => {
  try {
    const customer = await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    if (!customer) throw notFound('Customer not found');

    const bookings = await all<BookingRow>(`SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.customer_id = ? ORDER BY b.created_at DESC`, [customer.id]);
    const leads = await all<LeadRow>('SELECT * FROM leads WHERE customer_id = ? ORDER BY created_at DESC', [customer.id]);
    const payments = await all<PaymentRow>(
      `SELECT p.*, b.reference_number, c.name AS customer_name
     FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN customers c ON c.id = b.customer_id
     WHERE p.booking_id IN (SELECT id FROM bookings WHERE customer_id = ?) ORDER BY p.created_at DESC`,
      [customer.id],
    );
    const notes = await all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'customer' AND entity_id = ? ORDER BY created_at DESC", [customer.id]);
    const addresses = await all('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC', [customer.id]);

    ok(res, {
      customer: customerDTO(customer, {
        bookingsCount: bookings.length,
        lifetimeValuePaise: bookings.filter((b) => ['paid', 'partially_refunded'].includes(b.payment_status)).reduce((sum, b) => sum + b.total, 0),
      }),
      bookings: bookings.map(bookingDTO),
      leads: leads.map(leadDTO),
      payments: payments.map(paymentDTO),
      notes: notes.map(noteDTO),
      addresses,
    });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.post('/customers/:id/notes', requireAuth, async (req, res, next) => {
  try {
    const body = String(req.body?.body ?? '').trim();
    if (!body) throw badRequest('Note body is required');
    const customer = await get<CustomerRow>('SELECT id FROM customers WHERE id = ?', [req.params.id]);
    if (!customer) throw notFound('Customer not found');

    await run('INSERT INTO notes (id, entity_type, entity_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      newId('note'),
      'customer',
      customer.id,
      req.user?.id ?? null,
      req.user?.name ?? 'System',
      body,
      nowIso(),
    ]);

    await logActivity({ actor: req.user, entityType: 'customer', entityId: customer.id, action: 'customer_note_added' });
    const notes = await all<NoteRow>("SELECT * FROM notes WHERE entity_type = 'customer' AND entity_id = ? ORDER BY created_at DESC", [customer.id]);
    ok(res, { notes: notes.map(noteDTO) });
  } catch (error) {
    next(error);
  }
});

adminCrmRouter.patch('/customers/:id', requireAuth, async (req, res, next) => {
  try {
    const customer = await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    if (!customer) throw notFound('Customer not found');

    const updates: string[] = [];
    const values: (string | number | null)[] = [];
    if (typeof req.body?.notes === 'string') {
      updates.push('notes = ?');
      values.push(req.body.notes);
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      updates.push('name = ?');
      values.push(req.body.name.trim());
    }
    if (!updates.length) throw badRequest('Nothing to update');

    await run(`UPDATE customers SET ${updates.join(', ')}, updated_at = ? WHERE id = ?`, [...values, nowIso(), customer.id]);
    await logActivity({ actor: req.user, entityType: 'customer', entityId: customer.id, action: 'customer_updated' });
    const refreshed = await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [customer.id]);
    ok(res, { customer: refreshed ? customerDTO(refreshed) : null });
  } catch (error) {
    next(error);
  }
});

export { NOTE_ENTITIES };