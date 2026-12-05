import { Router } from 'express';
import { all } from '../../db';
import { requireAuth, requireRole } from '../../auth';
import { badRequest, ok } from '../../util';
import { logActivity } from '../../activity';
import { syncBookingsToSheet, syncLeadsToSheet } from '../../googleSheets';
import { GOOGLE_SHEETS_WEBHOOK_URL } from '../../env';

export const adminSheetsRouter = Router();

/** Tells the console whether the sheet bridge is configured and how many records exist. */
adminSheetsRouter.get('/', requireAuth, async (_req, res, next) => {
  try {
    const [bookings, leads] = await Promise.all([
      all<{ id: string }>('SELECT id FROM bookings'),
      all<{ id: string }>('SELECT id FROM leads'),
    ]);
    ok(res, {
      configured: Boolean(GOOGLE_SHEETS_WEBHOOK_URL),
      bookingCount: bookings.length,
      leadCount: leads.length,
    });
  } catch (error) {
    next(error);
  }
});

/** Pushes every booking and lead to the sheet so a new sheet can be backfilled. */
adminSheetsRouter.post('/sync', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    if (!GOOGLE_SHEETS_WEBHOOK_URL) throw badRequest('Google Sheets sync is not configured on this deployment');

    const [bookingRows, leadRows] = await Promise.all([
      all<{ id: string }>('SELECT id FROM bookings ORDER BY created_at ASC'),
      all<{ id: string }>('SELECT id FROM leads ORDER BY created_at ASC'),
    ]);
    const [synced, syncedLeads] = await Promise.all([
      syncBookingsToSheet(bookingRows.map((r) => r.id)),
      syncLeadsToSheet(leadRows.map((r) => r.id)),
    ]);

    await logActivity({
      actor: req.user,
      entityType: 'settings',
      entityId: 'google_sheets',
      action: 'sheets_sync',
      meta: { requested: bookingRows.length + leadRows.length, synced: synced + syncedLeads },
    });

    ok(res, {
      requested: bookingRows.length + leadRows.length,
      synced: synced + syncedLeads,
      bookings: { requested: bookingRows.length, synced },
      leads: { requested: leadRows.length, synced: syncedLeads },
    });
  } catch (error) {
    next(error);
  }
});
