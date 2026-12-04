import { Router } from 'express';
import { all } from '../../db';
import { requireAuth, requireRole } from '../../auth';
import { badRequest, ok } from '../../util';
import { logActivity } from '../../activity';
import { syncBookingsToSheet } from '../../googleSheets';
import { GOOGLE_SHEETS_WEBHOOK_URL } from '../../env';

export const adminSheetsRouter = Router();

/** Tells the console whether the sheet bridge is configured and how many bookings exist. */
adminSheetsRouter.get('/', requireAuth, async (_req, res, next) => {
  try {
    const row = await all<{ id: string }>('SELECT id FROM bookings');
    ok(res, {
      configured: Boolean(GOOGLE_SHEETS_WEBHOOK_URL),
      bookingCount: row.length,
    });
  } catch (error) {
    next(error);
  }
});

/** Pushes every booking to the sheet so a new sheet can be backfilled. */
adminSheetsRouter.post('/sync', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    if (!GOOGLE_SHEETS_WEBHOOK_URL) throw badRequest('Google Sheets sync is not configured on this deployment');

    const rows = await all<{ id: string }>('SELECT id FROM bookings ORDER BY created_at ASC');
    const synced = await syncBookingsToSheet(rows.map((r) => r.id));

    await logActivity({
      actor: req.user,
      entityType: 'settings',
      entityId: 'google_sheets',
      action: 'sheets_sync',
      meta: { requested: rows.length, synced },
    });

    ok(res, { requested: rows.length, synced });
  } catch (error) {
    next(error);
  }
});
