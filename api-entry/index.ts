import express from 'express';
import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import { attachUser } from '../server/auth';
import { bookingsRouter } from '../server/routes/bookings';
import { paymentsRouter } from '../server/routes/payments';
import { publicRouter } from '../server/routes/public';
import { quotesRouter } from '../server/routes/quotes';
import { adminRouter } from '../server/routes/admin';
import { HttpError } from '../server/util';
import { ensureSchema, isRemote } from '../server/db';
import { loadSettings } from '../server/settings';
import { loadServiceOverrides } from '../server/catalog';

const app = express();

app.disable('x-powered-by');
app.use(cors());

app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      (req as Request).rawBody = buf.toString('utf8');
    },
  }),
);

app.use(attachUser);

app.use('/api', publicRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/admin', adminRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message, details: error.details });
    return;
  }
  const message = error instanceof Error ? error.message : 'Unexpected server error';
  if (process.env.NODE_ENV !== 'production') console.error('[api]', error);
  res.status(500).json({ error: message });
});

/**
 * A serverless instance can be cold-started on any request, so the schema and
 * the in-memory caches are primed once per instance.
 */
let warm = false;

async function warmup(): Promise<void> {
  if (warm) return;
  if (isRemote()) await ensureSchema();
  await loadSettings();
  await loadServiceOverrides();
  warm = true;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    await warmup();
  } catch (error) {
    res.status(503).json({
      error: 'The database is not reachable. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the project environment.',
      detail: error instanceof Error ? error.message : String(error),
    });
    return;
  }
  app(req, res);
}
