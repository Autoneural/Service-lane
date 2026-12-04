import { Router } from 'express';
import { run } from '../../db';
import { adminServices } from '../../dto';
import { invalidateServiceOverrides } from '../../catalog';
import { allSettings, getSetting, setSetting } from '../../settings';
import { badRequest, notFound, ok, nowIso } from '../../util';
import { logActivity } from '../../activity';
import { requireAuth, requireRole } from '../../auth';

export const adminServicesRouter = Router();
export const adminSettingsRouter = Router();

const EDITABLE_KEYS = [
  'storeName',
  'supportEmail',
  'supportPhone',
  'taxPercent',
  'serviceableCities',
  'onlinePaymentsEnabled',
  'codEnabled',
];

adminServicesRouter.get('/', requireAuth, (_req, res) => {
  ok(res, { services: adminServices() });
});

/** Upsert a price/label override for a catalogue service. */
adminServicesRouter.patch('/:slug', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    const { slug } = req.params;
    const known = adminServices().find((service) => service.slug === slug);
    if (!known) throw notFound('Service not found in catalogue');

    const body = req.body ?? {};
    const updates: string[] = [];
    let price: number | null = null;
    let label: string | null = null;
    let active = true;

    if (body.demoPricePaise === null || body.demoPriceRupees === null) {
      updates.push('demo_price = excluded.demo_price');
      price = null;
    } else if (body.demoPricePaise !== undefined) {
      const next = Math.round(Number(body.demoPricePaise));
      if (!Number.isFinite(next) || next < 0) throw badRequest('Invalid price');
      updates.push('demo_price = excluded.demo_price');
      price = next;
    } else if (body.demoPriceRupees !== undefined) {
      const next = Math.round(Number(body.demoPriceRupees) * 100);
      if (!Number.isFinite(next) || next < 0) throw badRequest('Invalid price');
      updates.push('demo_price = excluded.demo_price');
      price = next;
    }

    if (typeof body.priceLabel === 'string') {
      updates.push('price_label = excluded.price_label');
      label = body.priceLabel || null;
    }
    if (typeof body.isActive === 'boolean') {
      updates.push('is_active = excluded.is_active');
      active = body.isActive;
    }

    if (updates.length === 0) throw badRequest('Nothing to update');

    await run(
      `INSERT INTO service_overrides (slug, demo_price, price_label, is_active, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(slug) DO UPDATE SET ${updates.join(', ')}, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      [slug, price, label, active ? 1 : 0, nowIso(), req.user?.id ?? null],
    );

    await invalidateServiceOverrides();
    await logActivity({ actor: req.user, entityType: 'service', entityId: slug, action: 'service_override_updated' });
    const service = adminServices().find((s) => s.slug === slug);
    ok(res, { service });
  } catch (error) {
    next(error);
  }
});

/** Remove the override so the service falls back to catalogue pricing. */
adminServicesRouter.delete('/:slug/override', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    await run('DELETE FROM service_overrides WHERE slug = ?', [req.params.slug]);
    await invalidateServiceOverrides();
    await logActivity({ actor: req.user, entityType: 'service', entityId: req.params.slug, action: 'service_override_removed' });
    ok(res, { reset: true });
  } catch (error) {
    next(error);
  }
});

adminSettingsRouter.get('/', requireAuth, async (_req, res, next) => {
  try {
    ok(res, { settings: await allSettings(), editableKeys: EDITABLE_KEYS });
  } catch (error) {
    next(error);
  }
});

adminSettingsRouter.patch('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const body = req.body as Record<string, unknown>;
    const applied: string[] = [];

    for (const key of EDITABLE_KEYS) {
      const value = body[key];
      if (value === undefined) continue;

      if (key === 'taxPercent') {
        const percent = Number(value);
        if (!Number.isFinite(percent) || percent < 0 || percent > 50) throw badRequest('Tax percent must be between 0 and 50');
        await setSetting(key, String(percent));
      } else if (key === 'serviceableCities') {
        if (!Array.isArray(value)) throw badRequest('serviceableCities must be an array');
        await setSetting(key, JSON.stringify(value.map((v) => String(v))));
      } else if (key === 'onlinePaymentsEnabled' || key === 'codEnabled') {
        await setSetting(key, value ? '1' : '0');
      } else {
        await setSetting(key, String(value ?? ''));
      }
      applied.push(key);
    }

    if (!applied.length) throw badRequest('No recognised settings to update');
    await logActivity({ actor: req.user, action: 'settings_updated', meta: { keys: applied } });
    ok(res, { settings: await allSettings() });
  } catch (error) {
    next(error);
  }
});

export { getSetting };