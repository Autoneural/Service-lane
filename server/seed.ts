import crypto from 'node:crypto';
import { get, run } from './db';
import { hashPassword } from './auth';
import { newId, nowIso } from './util';

/**
 * Bootstraps an initial owner account only when the users table is empty.
 * No fake staff, customer, booking, payment, or lead records are created.
 */
export async function seedIfEmpty(): Promise<boolean> {
  const userCount = Number((await get<{ n: number }>('SELECT COUNT(*) AS n FROM users'))?.n ?? 0);
  if (userCount > 0) return false;

  const email = (process.env.ADMIN_EMAIL || 'official.servicelane15@gmail.com').trim().toLowerCase();
  const providedPassword = process.env.ADMIN_PASSWORD?.trim();
  const password = providedPassword || crypto.randomBytes(12).toString('base64url');

  await run(
    'INSERT INTO users (id, email, name, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
    [newId('usr'), email, 'ServiceLane Admin', await hashPassword(password), 'owner', nowIso()],
  );

  if (!providedPassword) {
    console.log(`[bootstrap] Created initial owner account ${email} with one-time password: ${password}`);
  }
  return true;
}
