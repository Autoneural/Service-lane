import { Router } from 'express';
import type { Request, Response } from 'express';
import { all, get } from '../../db';
import type { BookingRow, LeadRow, NoteRow, TaskRow } from '../../dto';
import { bookingDTO, leadDTO, taskDTO, BOOKING_SELECT, BOOKING_STATUS_LABELS } from '../../dto';
import { recentActivity } from '../../activity';
import { ok, startOfDay, daysAgo } from '../../util';
import { requireAuth } from '../../auth';

export const adminDashboardRouter = Router();

async function count(sql: string, params: (string | number)[] = []): Promise<number> {
  const row = await get<{ n: number }>(sql, params);
  return Number(row?.n ?? 0);
}

async function sum(sql: string, params: (string | number)[] = []): Promise<number> {
  const row = await get<{ total: number | null }>(sql, params);
  return Number(row?.total ?? 0);
}

async function dashboardHandler(_req: Request, res: Response): Promise<void> {
  const today = startOfDay();
  const week = daysAgo(7);
  const month = daysAgo(30);

  const revenueRows = await all<{ day: string; revenue: number; orders: number }>(
    `SELECT substr(created_at,1,10) AS day, SUM(total) AS revenue, COUNT(*) AS orders
     FROM bookings
     WHERE payment_status IN ('paid','partially_refunded')
     GROUP BY substr(created_at,1,10)
     ORDER BY day DESC
     LIMIT 30`,
  );

  const series: { date: string; label: string; revenuePaise: number; orders: number }[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const row = revenueRows.find((r) => r.day === key);
    series.push({
      date: key,
      label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      revenuePaise: Number(row?.revenue ?? 0),
      orders: Number(row?.orders ?? 0),
    });
  }

  const statusRows = await all<{ status: string; n: number }>('SELECT status, COUNT(*) AS n FROM bookings GROUP BY status');
  const stageRows = await all<{ stage: string; n: number; value: number | null }>('SELECT stage, COUNT(*) AS n, SUM(value_estimate) AS value FROM leads GROUP BY stage');

  const recentOrders = (await all<BookingRow>(`SELECT ${BOOKING_SELECT} FROM bookings b JOIN customers c ON c.id = b.customer_id ORDER BY b.created_at DESC LIMIT 8`)).map(bookingDTO);

  const recentLeads = (await all<LeadRow>('SELECT l.*, u.name AS assignee_name FROM leads l LEFT JOIN users u ON u.id = l.assigned_to ORDER BY l.created_at DESC LIMIT 8')).map(leadDTO);

  const tasks = (await all<TaskRow>(
    `SELECT t.*, u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id = t.assigned_to
     WHERE t.status = 'open' ORDER BY COALESCE(t.due_date, '9999') ASC, t.created_at DESC LIMIT 10`,
  )).map(taskDTO);

  ok(res, {
    kpis: {
      ordersToday: await count('SELECT COUNT(*) AS n FROM bookings WHERE created_at >= ?', [today]),
      orders7d: await count('SELECT COUNT(*) AS n FROM bookings WHERE created_at >= ?', [week]),
      orders30d: await count('SELECT COUNT(*) AS n FROM bookings WHERE created_at >= ?', [month]),
      revenue30dPaise: await sum("SELECT SUM(total) AS total FROM bookings WHERE payment_status IN ('paid','partially_refunded') AND created_at >= ?", [month]),
      revenueAllTimePaise: await sum("SELECT SUM(total) AS total FROM bookings WHERE payment_status IN ('paid','partially_refunded')"),
      pendingPayments: await count("SELECT COUNT(*) AS n FROM payments WHERE status = 'created'"),
      unpaidBookings: await count("SELECT COUNT(*) AS n FROM bookings WHERE payment_status IN ('unpaid','pending')"),
      leadsNew: await count("SELECT COUNT(*) AS n FROM leads WHERE stage = 'new'"),
      pipelineValuePaise: await sum("SELECT SUM(value_estimate) AS total FROM leads WHERE stage IN ('new','contacted','quoted')"),
      openTasks: await count("SELECT COUNT(*) AS n FROM tasks WHERE status = 'open'"),
      customers: await count('SELECT COUNT(*) AS n FROM customers'),
      refundedPaise: await sum('SELECT SUM(refund_amount) AS total FROM payments'),
      simulatedPayments: await count("SELECT COUNT(*) AS n FROM payments WHERE simulated = 1"),
    },
    revenueSeries: series,
    ordersByStatus: Object.keys(BOOKING_STATUS_LABELS).map((status) => ({
      status,
      label: BOOKING_STATUS_LABELS[status],
      count: Number(statusRows.find((r) => r.status === status)?.n ?? 0),
    })),
    leadsByStage: ['new', 'contacted', 'quoted', 'won', 'lost'].map((stage) => ({
      stage,
      count: Number(stageRows.find((r) => r.stage === stage)?.n ?? 0),
      valuePaise: Number(stageRows.find((r) => r.stage === stage)?.value ?? 0),
    })),
    recentOrders,
    recentLeads,
    tasks,
    activity: await recentActivity(15),
  });
}

adminDashboardRouter.get('/', requireAuth, dashboardHandler);
adminDashboardRouter.get('/dashboard', requireAuth, dashboardHandler);

/** Notes attached to an entity (used by the order/lead side panels). */
adminDashboardRouter.get('/notes', requireAuth, async (req: Request, res: Response, next) => {
  try {
    const entityType = String(req.query.entityType ?? '');
    const entityId = String(req.query.entityId ?? '');
    if (!entityType || !entityId) {
      res.status(400).json({ error: 'entityType and entityId are required' });
      return;
    }
    const rows = await all<NoteRow>('SELECT * FROM notes WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC', [entityType, entityId]);
    ok(res, { notes: rows });
  } catch (error) {
    next(error);
  }
});