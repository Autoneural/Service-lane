import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { all, get, run } from '../../db';
import type { AuthUser, Role } from '../../auth';
import { hashPassword, requireAuth, requireRole, signToken, verifyPassword } from '../../auth';
import { JWT_SECRET } from '../../env';
import { sendOtpEmail } from '../../mailer';
import { badRequest, forbidden, hmacSha256Hex, newId, notFound, nowIso, ok, safeEqual, unauthorized } from '../../util';
import type { UserAdminDTO } from '../../dto';
import { logActivity } from '../../activity';

export const adminAuthRouter = Router();

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: Role;
  is_active: number;
  created_at: string;
  last_login_at: string | null;
}

function toDTO(row: UserRow): UserAdminDTO {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

const PUBLIC_USER = (user: AuthUser) => ({ id: user.id, email: user.email, name: user.name, role: user.role });

adminAuthRouter.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }
    const user = await get<UserRow>('SELECT * FROM users WHERE email = ?', [email]);
    if (!user || user.is_active !== 1) throw unauthorized('Invalid credentials');

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) throw unauthorized('Invalid credentials');

    await run('UPDATE users SET last_login_at = ? WHERE id = ?', [nowIso(), user.id]);
    await logActivity({ actor: { id: user.id, email: user.email, name: user.name, role: user.role }, action: 'admin_login' });

    ok(res, { token: signToken({ id: user.id, email: user.email, name: user.name, role: user.role }), user: PUBLIC_USER({ id: user.id, email: user.email, name: user.name, role: user.role }) });
  } catch (error) {
    next(error);
  }
});

adminAuthRouter.get('/me', (req, res) => {
  ok(res, { user: req.user ? PUBLIC_USER(req.user) : null });
});

adminAuthRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const current = String(req.body?.currentPassword ?? '');
    const next = String(req.body?.newPassword ?? '');
    if (next.length < 8) throw badRequest('New password must be at least 8 characters');
    const user = await get<UserRow>('SELECT * FROM users WHERE id = ?', [req.user!.id]);
    if (!user) throw unauthorized('User not found');
    if (!(await verifyPassword(current, user.password_hash))) throw unauthorized('Current password is incorrect');
    await run('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(next), user.id]);
    ok(res, { updated: true });
  } catch (error) {
    next(error);
  }
});

adminAuthRouter.post('/request-reset', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw badRequest('Please enter a valid staff email');

    const user = await get<UserRow>('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
    if (user) {
      const latest = await get<{ created_at: string; used_at: string | null }>(
        'SELECT created_at, used_at FROM staff_otps WHERE email = ? ORDER BY created_at DESC LIMIT 1',
        [email],
      );
      if (latest && !latest.used_at && Date.now() - Date.parse(latest.created_at) < 45_000) {
        throw badRequest('Please wait a few seconds before requesting another code');
      }
      const code = String(crypto.randomInt(100000, 1000000));
      const now = nowIso();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      const codeHash = hmacSha256Hex(`staff-reset:${email}:${code}`, JWT_SECRET);

      await run('UPDATE staff_otps SET used_at = ? WHERE email = ? AND used_at IS NULL', [now, email]);
      await run(
        'INSERT INTO staff_otps (id, email, code_hash, expires_at, attempts, created_at) VALUES (?, ?, ?, ?, 0, ?)',
        [newId('sotp'), email, codeHash, expiresAt, now],
      );
      await sendOtpEmail(email, code, 'reset');
    }
    ok(res, { sent: true, message: 'If an active staff account exists for that email, a reset code has been sent.' });
  } catch (error) {
    next(error);
  }
});

adminAuthRouter.post('/reset-password', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const code = String(req.body?.otp ?? '').trim();
    const nextPassword = String(req.body?.newPassword ?? '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw badRequest('Please enter a valid staff email');
    if (!/^\d{6}$/.test(code)) throw badRequest('Enter the 6-digit verification code');
    if (nextPassword.length < 8) throw badRequest('New password must be at least 8 characters');

    const user = await get<UserRow>('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
    if (!user) throw badRequest('Invalid or expired verification code');

    const otpRow = await get<{ id: string; code_hash: string; expires_at: string; attempts: number }>(
      'SELECT id, code_hash, expires_at, attempts FROM staff_otps WHERE email = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1',
      [email],
    );
    if (!otpRow || Date.now() > Date.parse(otpRow.expires_at)) {
      throw badRequest('Verification code expired — please request a new code');
    }
    if (otpRow.attempts >= 5) {
      throw badRequest('Too many incorrect attempts — please request a new code');
    }

    const expected = hmacSha256Hex(`staff-reset:${email}:${code}`, JWT_SECRET);
    if (!safeEqual(expected, otpRow.code_hash)) {
      await run('UPDATE staff_otps SET attempts = attempts + 1 WHERE id = ?', [otpRow.id]);
      throw unauthorized('Incorrect verification code');
    }

    await run('UPDATE staff_otps SET used_at = ? WHERE id = ?', [nowIso(), otpRow.id]);
    await run('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(nextPassword), user.id]);
    await logActivity({ actor: { id: user.id, email: user.email, name: user.name, role: user.role }, action: 'admin_password_reset' });
    ok(res, { reset: true, message: 'Password updated. Sign in with your new password.' });
  } catch (error) {
    next(error);
  }
});

adminAuthRouter.get('/team', requireAuth, async (_req, res, next) => {
  try {
    const rows = await all<UserRow>(
      `SELECT id, email, name, role, is_active, created_at, last_login_at
       FROM users WHERE is_active = 1
       ORDER BY CASE role WHEN 'owner' THEN 1 WHEN 'admin' THEN 2 WHEN 'manager' THEN 3 ELSE 4 END, name ASC`,
    );
    ok(res, { team: rows.map((r) => ({ id: r.id, name: r.name, email: r.email, role: r.role })) });
  } catch (error) {
    next(error);
  }
});

adminAuthRouter.get('/users', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const rows = await all<UserRow>('SELECT * FROM users ORDER BY created_at ASC');
    ok(res, { users: rows.map(toDTO) });
  } catch (error) {
    next(error);
  }
});

adminAuthRouter.post('/users', requireAuth, requireRole('owner'), async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const name = String(req.body?.name ?? '').trim();
    const password = String(req.body?.password ?? '');
    const role = String(req.body?.role ?? 'support') as Role;
    if (!email || !name || password.length < 8) throw badRequest('Email, name and an 8+ character password are required');
    if (!['owner', 'admin', 'manager', 'support'].includes(role)) throw badRequest('Invalid role');

    const existing = await get<UserRow>('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) throw badRequest('A user with that email already exists');

    const id = newId('usr');
    await run('INSERT INTO users (id, email, name, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)', [
      id,
      email,
      name,
      await hashPassword(password),
      role,
      nowIso(),
    ]);
    await logActivity({ actor: req.user, entityType: 'user', entityId: id, action: 'user_created', meta: { email, role } });
    ok(res, { user: toDTO((await get<UserRow>('SELECT * FROM users WHERE id = ?', [id])) as UserRow) });
  } catch (error) {
    next(error);
  }
});

adminAuthRouter.patch('/users/:id', requireAuth, requireRole('owner'), async (req, res, next) => {
  try {
    const target = await get<UserRow>('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!target) throw notFound('User not found');

    const updates: string[] = [];
    const params: (string | number)[] = [];

    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      updates.push('name = ?');
      params.push(req.body.name.trim());
    }
    if (typeof req.body?.role === 'string') {
      if (!['owner', 'admin', 'manager', 'support'].includes(req.body.role)) throw badRequest('Invalid role');
      updates.push('role = ?');
      params.push(req.body.role);
    }
    if (typeof req.body?.isActive === 'boolean') {
      if (target.id === req.user!.id && !req.body.isActive) throw forbidden('You cannot deactivate your own account');
      updates.push('is_active = ?');
      params.push(req.body.isActive ? 1 : 0);
    }
    if (typeof req.body?.password === 'string' && req.body.password) {
      if (req.body.password.length < 8) throw badRequest('Password must be at least 8 characters');
      updates.push('password_hash = ?');
      params.push(await bcrypt.hash(req.body.password, 10));
    }

    if (!updates.length) throw badRequest('Nothing to update');
    params.push(target.id);
    await run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    await logActivity({ actor: req.user, entityType: 'user', entityId: target.id, action: 'user_updated' });
    ok(res, { user: toDTO((await get<UserRow>('SELECT * FROM users WHERE id = ?', [target.id])) as UserRow) });
  } catch (error) {
    next(error);
  }
});