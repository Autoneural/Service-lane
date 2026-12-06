import { Router } from 'express';
import { catalogWithOverrides, findService, listServices, SERVICEABLE_CITIES } from '../catalog';
import { publicConfig } from '../settings';
import { ok } from '../util';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => {
  ok(res, { status: 'ok', service: 'servicelance-api', time: new Date().toISOString() });
});

publicRouter.get('/config', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  ok(res, publicConfig());
});

/** Full storefront catalogue with admin price overrides applied. */
publicRouter.get('/catalog', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  ok(res, { categories: catalogWithOverrides(), cities: SERVICEABLE_CITIES, serviceCount: listServices().length });
});

publicRouter.get('/services/:slug', (req, res) => {
  const service = findService(req.params.slug);
  if (!service) {
    res.status(404).json({ error: 'Service not found' });
    return;
  }
  ok(res, { service });
});