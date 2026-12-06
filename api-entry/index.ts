import express from 'express';
import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import { attachUser } from '../server/auth';
import { bookingsRouter } from '../server/routes/bookings';
import { customerAuthRouter } from '../server/routes/customerAuth';
import { paymentsRouter } from '../server/routes/payments';
import { publicRouter } from '../server/routes/public';
import { quotesRouter } from '../server/routes/quotes';
import { adminRouter } from '../server/routes/admin';
import { seoRouter } from '../server/seo';
import { HttpError } from '../server/util';
import { ensureSchema, isRemote } from '../server/db';
import { loadSettings } from '../server/settings';
import { loadServiceOverrides } from '../server/catalog';
import { seedIfEmpty } from '../server/seed';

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
app.use('/api/auth', customerAuthRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/admin', adminRouter);
app.use(seoRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message, details: error.details });
    return;
  }
  const parseStatus = Number(
    (error as { status?: number; statusCode?: number }).status
      ?? (error as { statusCode?: number }).statusCode,
  );
  if (Number.isInteger(parseStatus) && parseStatus >= 400 && parseStatus < 500) {
    res.status(parseStatus).json({ error: parseStatus === 413 ? 'Request body is too large' : 'Invalid request body' });
    return;
  }
  console.error('[api]', error);
  res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Unexpected server error' : error instanceof Error ? error.message : 'Unexpected server error' });
});

/**
 * A serverless instance can be cold-started on any request, so the schema and
 * the in-memory caches are primed once per instance.
 */
let warm = false;

async function warmup(): Promise<void> {
  if (warm) return;
  if (isRemote()) await ensureSchema();
  await seedIfEmpty();
  await loadSettings();
  await loadServiceOverrides();
  warm = true;
}

const READ_ONLY_FS = /ENOENT|EACCES|EROFS|read-only/i;

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    await warmup();
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const onServerless = Boolean(process.env.VERCEL ?? process.env.AWS_LAMBDA_FUNCTION_NAME);
    res.status(503).json({
      error: onServerless && READ_ONLY_FS.test(detail)
        ? 'No database is configured for this deployment. Add DATABASE_URL or the Turso variables to the project environment.'
        : 'The database is not reachable. Check DATABASE_URL or the Turso variables in the project environment.',
      detail: onServerless ? undefined : detail,
    });
    return;
  }
  app(req, res);
}
