import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { attachUser } from './auth';
import { PORT, ROOT_DIR, isProduction } from './env';
import { ensureSchema } from './db';
import { loadSettings } from './settings';
import { loadServiceOverrides } from './catalog';
import { bookingsRouter } from './routes/bookings';
import { paymentsRouter } from './routes/payments';
import { publicRouter } from './routes/public';
import { quotesRouter } from './routes/quotes';
import { adminRouter } from './routes/admin';
import { seedIfEmpty } from './seed';
import { HttpError } from './util';

const app = express();

app.disable('x-powered-by');
app.use(cors());

// The webhook handler needs the raw body for signature verification.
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

const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h', index: false }));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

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
  res.status(500).json({ error: isProduction() ? 'Unexpected server error' : error instanceof Error ? error.message : 'Unexpected server error' });
});

async function start(): Promise<void> {
  // Warm-up failures must not take the process down: a suspended managed
  // database recovers on the next request.
  try {
    await ensureSchema();
    await loadSettings();
    await loadServiceOverrides();
  } catch (error) {
    console.error('[boot] warm-up failed, will retry on the next request:', error instanceof Error ? error.message : error);
  }
  const seeded = await seedIfEmpty();
  app.listen(PORT, () => {
    console.log(`ServiceLane API listening on http://localhost:${PORT}`);
    if (seeded) console.log('First run: staff accounts and demo data seeded.');
    console.log(`Admin panel: http://localhost:${PORT}/admin`);
  });
}

void start();