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
import { customerAuthRouter } from './routes/customerAuth';
import { paymentsRouter } from './routes/payments';
import { publicRouter } from './routes/public';
import { quotesRouter } from './routes/quotes';
import { adminRouter } from './routes/admin';
import { seoRouter, handleDocumentRequest } from './seo';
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

let warmupPromise: Promise<boolean> | null = null;

function ensureWarm(): Promise<boolean> {
  if (!warmupPromise) {
    warmupPromise = (async () => {
      try {
        await ensureSchema();
        await loadSettings();
        await loadServiceOverrides();
        return await seedIfEmpty();
      } catch (error) {
        // Reset on failure so the next request can retry waking a suspended DB.
        warmupPromise = null;
        throw error;
      }
    })();
  }
  return warmupPromise;
}

app.use('/api', async (req, res, next) => {
  if (req.path === '/health') {
    next();
    return;
  }
  try {
    await ensureWarm();
    next();
  } catch (error) {
    console.error('[boot] warm-up failed:', error instanceof Error ? error.message : error);
    res.status(503).json({ error: 'Service is warming up, please retry shortly.' });
  }
});

app.use('/api', publicRouter);
app.use('/api/auth', customerAuthRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/admin', adminRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.use(seoRouter);

const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  const indexHtmlPath = path.join(distDir, 'index.html');
  app.use(
    express.static(distDir, {
      maxAge: '1d',
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        } else if (/[.-][A-Za-z0-9_-]{6,}\.(js|css|webp|jpg|png|svg|woff2?)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );
  app.get('*', (req, res) => {
    handleDocumentRequest(req, res, indexHtmlPath);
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

function start(): void {
  // Bind immediately so Hostinger/Passenger's 3-second startup check never fires
  // while a suspended managed database is waking up.
  app.listen(PORT, () => {
    console.log(`ServiceLane API listening on http://localhost:${PORT}`);
    console.log(`Admin panel: http://localhost:${PORT}/admin`);
  });

  ensureWarm()
    .then((seeded) => {
      if (seeded) console.log('First run: staff accounts and initial data seeded.');
    })
    .catch((error) => {
      console.error('[boot] warm-up failed, will retry on the next request:', error instanceof Error ? error.message : error);
    });
}

start();