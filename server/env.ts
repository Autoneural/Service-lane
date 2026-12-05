import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * Repository root, found by walking up to package.json. The same code runs from
 * /server during development, from /api on Vercel and from a bundle at the root
 * on hosts that start the server directly.
 */
function findRoot(start: string): string {
  let dir = start;
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    dir = path.dirname(dir);
  }
  return path.resolve(start, '..');
}

export const ROOT_DIR = findRoot(here);

const looksLikePlaceholder = (value: string) =>
  !value || value.startsWith('MY_') || value.includes('your-') || value.includes('YOUR_') || value.includes('REPLACE_');

/**
 * Loads .env files and lets non-placeholder values override cached host
 * environment placeholders (e.g. Hostinger hPanel updating config/.env).
 */
function hydrateEnv(): void {
  if (process.env.NODE_ENV === 'test') return;
  const candidates = [
    path.join(ROOT_DIR, '.env'),
    path.resolve(ROOT_DIR, '../../config/.env'),
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const parsed = dotenv.parse(fs.readFileSync(file));
    for (const [key, value] of Object.entries(parsed)) {
      if (!value) continue;
      const current = process.env[key];
      if (!current || (looksLikePlaceholder(current) && !looksLikePlaceholder(value))) {
        process.env[key] = value;
      }
    }
  }
}

hydrateEnv();

function str(name: string, fallback = ''): string {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

export const PORT = Number(str('PORT', '8787'));
export const JWT_SECRET = str('JWT_SECRET', 'dev-insecure-secret-change-me');
export const JWT_EXPIRES_IN = str('JWT_EXPIRES_IN', '12h');
export const DB_PATH = path.resolve(ROOT_DIR, str('DB_PATH', 'data/servicelance.db'));

/** Managed databases. Set one of these in hosted deployments. */
export const TURSO_DATABASE_URL = str('TURSO_DATABASE_URL');
export const TURSO_AUTH_TOKEN = str('TURSO_AUTH_TOKEN');
export const DATABASE_URL = str('DATABASE_URL') || str('POSTGRES_URL');
export const APP_URL = str('APP_URL', 'http://localhost:3000');

/** Razorpay credentials. Leave blank to run the payment flow in simulation mode. */
export const RAZORPAY_KEY_ID = str('RAZORPAY_KEY_ID');
export const RAZORPAY_KEY_SECRET = str('RAZORPAY_KEY_SECRET');
export const RAZORPAY_WEBHOOK_SECRET = str('RAZORPAY_WEBHOOK_SECRET');

/** Google Sheets bridge. Leave blank to skip the sheet sync entirely. */
export const GOOGLE_SHEETS_WEBHOOK_URL = str('GOOGLE_SHEETS_WEBHOOK_URL');
export const GOOGLE_SHEETS_TOKEN = str('GOOGLE_SHEETS_TOKEN');

/** Optional SMTP credentials for transactional email; falls back to sendmail on host. */
export const SMTP_HOST = str('SMTP_HOST');
export const SMTP_PORT = Number(str('SMTP_PORT', '465'));
export const SMTP_USER = str('SMTP_USER');
export const SMTP_PASS = str('SMTP_PASS');
export const SMTP_FROM = str('SMTP_FROM', 'ServiceLane <no-reply@servicelane.in>');
export const SMTP_REPLY_TO = str('SMTP_REPLY_TO', 'official.servicelane15@gmail.com');

/** True when no real Razorpay credentials are configured (local test mode). */
export const SIMULATE_PAYMENTS = looksLikePlaceholder(RAZORPAY_KEY_ID) || looksLikePlaceholder(RAZORPAY_KEY_SECRET);

export const CURRENCY = 'INR';
export const STORE_NAME = str('STORE_NAME', 'ServiceLane');
export const DEFAULT_TAX_PERCENT = Number(str('DEFAULT_TAX_PERCENT', '18'));

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}