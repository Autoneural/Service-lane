import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Router, type Request, type Response } from 'express';
import { hashPassword, verifyPassword } from '../auth';
import { all, get, parseJson, run } from '../db';
import {
  bookingDTO,
  leadDTO,
  type BookingRow,
  type CustomerRow,
  type LeadRow,
} from '../dto';
import { JWT_SECRET } from '../env';
import { sendOtpEmail, type OtpPurpose } from '../mailer';
import { logActivity } from '../activity';
import {
  badRequest,
  conflict,
  created,
  hmacSha256Hex,
  newId,
  notFound,
  nowIso,
  ok,
  safeEqual,
  unauthorized,
} from '../util';

export const customerAuthRouter = Router();

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 45 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const CUSTOMER_JWT_TTL = '30d';

interface CustomerTokenPayload {
  kind: 'customer';
  sub: string;
  email: string;
}

interface OtpRow {
  id: string;
  email: string;
  purpose: OtpPurpose;
  code_hash: string;
  expires_at: string;
  attempts: number;
  used_at: string | null;
  created_at: string;
}

interface AddressRow {
  id: string;
  customer_id: string;
  label: string;
  city: string | null;
  locality: string | null;
  pin_code: string | null;
  address_line: string | null;
  is_default: number;
  created_at: string;
}

function normaliseEmail(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function normaliseMobile(raw: unknown): string {
  return String(raw ?? '').replace(/\D/g, '').slice(-10);
}

function hashOtp(email: string, purpose: OtpPurpose, code: string): string {
  return hmacSha256Hex(`otp:${purpose}:${email}:${code}`, JWT_SECRET);
}

function signCustomerToken(customer: CustomerRow): string {
  const payload: CustomerTokenPayload = {
    kind: 'customer',
    sub: customer.id,
    email: customer.email ?? '',
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: CUSTOMER_JWT_TTL });
}

export async function requireCustomer(req: Request): Promise<CustomerRow> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) throw unauthorized('Please sign in to continue');
  const token = header.slice('Bearer '.length).trim();
  let payload: CustomerTokenPayload;
  try {
    payload = jwt.verify(token, JWT_SECRET) as CustomerTokenPayload;
  } catch {
    throw unauthorized('Session expired — please sign in again');
  }
  if (payload.kind !== 'customer' || !payload.sub) {
    throw unauthorized('Invalid customer session');
  }
  const customer = await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [payload.sub]);
  if (!customer) throw unauthorized('Account not found');
  return customer;
}

async function customerBundle(customer: CustomerRow) {
  const emailLower = (customer.email ?? '').trim().toLowerCase();
  const [bookings, leads, addresses] = await Promise.all([
    all<BookingRow>(
      `SELECT b.*, c.name AS customer_name, c.mobile AS customer_mobile, c.email AS customer_email
       FROM bookings b JOIN customers c ON c.id = b.customer_id
       WHERE b.customer_id = ?
       ORDER BY b.created_at DESC`,
      [customer.id],
    ),
    all<LeadRow>(
      emailLower
        ? `SELECT * FROM leads WHERE customer_id = ? OR LOWER(COALESCE(email, '')) = ? ORDER BY created_at DESC`
        : `SELECT * FROM leads WHERE customer_id = ? ORDER BY created_at DESC`,
      emailLower ? [customer.id, emailLower] : [customer.id],
    ),
    all<AddressRow>('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, created_at DESC', [customer.id]),
  ]);

  return {
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email ?? '',
      mobile: customer.mobile,
      emailVerified: customer.email_verified === 1,
      hasPassword: Boolean(customer.password_hash),
    },
    bookings: bookings.map(bookingDTO),
    quotes: leads.map(leadDTO),
    addresses: addresses.map((a) => ({
      id: a.id,
      label: a.label,
      city: a.city ?? '',
      locality: a.locality ?? '',
      pinCode: a.pin_code ?? '',
      addressLine: a.address_line ?? '',
      isDefault: a.is_default === 1,
    })),
    savedServiceIds: parseJson<string[]>(customer.saved_services_json, []),
  };
}

async function consumeOtp(email: string, purpose: OtpPurpose, codeInput: unknown): Promise<void> {
  const code = String(codeInput ?? '').trim();
  if (!/^\d{6}$/.test(code)) throw badRequest('Enter the 6-digit verification code sent to your email');

  const row = await get<OtpRow>(
    `SELECT * FROM customer_otps
     WHERE email = ? AND purpose = ? AND used_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [email, purpose],
  );
  if (!row) throw badRequest('No active verification code found — please request a new code');
  if (Date.now() > Date.parse(row.expires_at)) {
    throw badRequest('Verification code has expired — please request a new code');
  }
  if (row.attempts >= MAX_OTP_ATTEMPTS) {
    throw badRequest('Too many incorrect attempts — please request a new code');
  }

  const expected = hashOtp(email, purpose, code);
  if (!safeEqual(expected, row.code_hash)) {
    await run('UPDATE customer_otps SET attempts = attempts + 1 WHERE id = ?', [row.id]);
    throw unauthorized('Incorrect verification code');
  }

  await run('UPDATE customer_otps SET used_at = ? WHERE id = ?', [nowIso(), row.id]);
}

async function issueOtp(email: string, purpose: OtpPurpose): Promise<void> {
  const latest = await get<OtpRow>(
    'SELECT * FROM customer_otps WHERE email = ? AND purpose = ? ORDER BY created_at DESC LIMIT 1',
    [email, purpose],
  );
  if (latest && !latest.used_at && Date.now() - Date.parse(latest.created_at) < OTP_COOLDOWN_MS) {
    throw badRequest('Please wait a few seconds before requesting another code');
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const now = nowIso();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  await run(
    'UPDATE customer_otps SET used_at = ? WHERE email = ? AND purpose = ? AND used_at IS NULL',
    [now, email, purpose],
  );
  await run(
    `INSERT INTO customer_otps (id, email, purpose, code_hash, expires_at, attempts, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [newId('otp'), email, purpose, hashOtp(email, purpose, code), expiresAt, now],
  );

  await sendOtpEmail(email, code, purpose);
}

customerAuthRouter.post('/request-otp', async (req: Request, res: Response, next) => {
  try {
    const email = normaliseEmail(req.body?.email);
    const purpose = String(req.body?.purpose ?? '') as OtpPurpose;
    if (!isValidEmail(email)) throw badRequest('Please enter a valid email address');
    if (!['login', 'signup', 'reset'].includes(purpose)) throw badRequest('Invalid verification purpose');

    const existing = await get<CustomerRow>(
      "SELECT * FROM customers WHERE LOWER(COALESCE(email, '')) = ? LIMIT 1",
      [email],
    );

    if (purpose === 'signup') {
      if (existing?.password_hash) {
        throw conflict('An account already exists for this email. Please sign in or reset your password.');
      }
      await issueOtp(email, 'signup');
      ok(res, { sent: true, message: `Verification code sent to ${email}.` });
      return;
    }

    if (purpose === 'login') {
      if (!existing) {
        throw notFound('No account found for this email. Create a profile first.');
      }
      await issueOtp(email, 'login');
      ok(res, { sent: true, message: `Sign-in code sent to ${email}.` });
      return;
    }

    // Password reset: do not reveal whether the email exists.
    if (existing) {
      await issueOtp(email, 'reset');
    }
    ok(res, { sent: true, message: 'If an account exists for that email, a reset code has been sent.' });
  } catch (error) {
    next(error);
  }
});

customerAuthRouter.post('/signup', async (req: Request, res: Response, next) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const mobile = normaliseMobile(req.body?.mobile);
    const email = normaliseEmail(req.body?.email);
    const password = String(req.body?.password ?? '');

    if (name.length < 2) throw badRequest('Please enter your full name');
    if (mobile.length !== 10) throw badRequest('Please enter a valid 10-digit mobile number');
    if (!isValidEmail(email)) throw badRequest('Please enter a valid email address');
    if (password.length < 8) throw badRequest('Password must be at least 8 characters');

    const byEmail = await get<CustomerRow>(
      "SELECT * FROM customers WHERE LOWER(COALESCE(email, '')) = ? LIMIT 1",
      [email],
    );
    if (byEmail?.password_hash) {
      throw conflict('An account already exists for this email. Please sign in instead.');
    }

    await consumeOtp(email, 'signup', req.body?.otp);

    const passwordHash = await hashPassword(password);
    const now = nowIso();
    const byMobile = await get<CustomerRow>('SELECT * FROM customers WHERE mobile = ?', [mobile]);

    let customerId: string;
    if (byMobile && (!byMobile.email || byMobile.email.toLowerCase() === email)) {
      customerId = byMobile.id;
      await run(
        `UPDATE customers
         SET name = ?, email = ?, password_hash = ?, email_verified = 1, last_login_at = ?, updated_at = ?
         WHERE id = ?`,
        [name, email, passwordHash, now, now, customerId],
      );
    } else if (byMobile && byMobile.password_hash) {
      throw conflict('This mobile number is already registered to another account.');
    } else if (byEmail) {
      customerId = byEmail.id;
      await run(
        `UPDATE customers
         SET name = ?, mobile = ?, password_hash = ?, email_verified = 1, last_login_at = ?, updated_at = ?
         WHERE id = ?`,
        [name, mobile, passwordHash, now, now, customerId],
      );
    } else {
      customerId = newId('cus');
      await run(
        `INSERT INTO customers (id, name, email, mobile, password_hash, email_verified, saved_services_json, last_login_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, '[]', ?, ?, ?)`,
        [customerId, name, email, mobile, passwordHash, now, now, now],
      );
    }

    const customer = (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [customerId])) as CustomerRow;
    await logActivity({ entityType: 'customer', entityId: customer.id, action: 'customer_registered', meta: { email } });
    created(res, { token: signCustomerToken(customer), ...(await customerBundle(customer)) });
  } catch (error) {
    next(error);
  }
});

customerAuthRouter.post('/login', async (req: Request, res: Response, next) => {
  try {
    const email = normaliseEmail(req.body?.email ?? req.body?.identifier);
    const otp = req.body?.otp;
    const password = String(req.body?.password ?? '');

    let customer: CustomerRow | undefined;

    if (otp !== undefined && String(otp).trim() !== '') {
      if (!isValidEmail(email)) throw badRequest('Please enter a valid email address');
      customer = await get<CustomerRow>(
        "SELECT * FROM customers WHERE LOWER(COALESCE(email, '')) = ? LIMIT 1",
        [email],
      );
      if (!customer) throw unauthorized('Account not found for this email');
      await consumeOtp(email, 'login', otp);
      await run(
        'UPDATE customers SET email_verified = 1, last_login_at = ?, updated_at = ? WHERE id = ?',
        [nowIso(), nowIso(), customer.id],
      );
    } else {
      const rawIdentifier = String(req.body?.identifier ?? req.body?.email ?? '').trim();
      if (!rawIdentifier || !password) throw badRequest('Email or mobile and password are required');

      if (rawIdentifier.includes('@')) {
        customer = await get<CustomerRow>(
          "SELECT * FROM customers WHERE LOWER(COALESCE(email, '')) = ? LIMIT 1",
          [rawIdentifier.toLowerCase()],
        );
      } else {
        const mobile = normaliseMobile(rawIdentifier);
        if (mobile.length !== 10) throw badRequest('Enter a valid email address or 10-digit mobile number');
        customer = await get<CustomerRow>('SELECT * FROM customers WHERE mobile = ?', [mobile]);
      }

      if (!customer || !customer.password_hash) {
        throw unauthorized('Invalid credentials — or sign in using Email OTP');
      }
      const valid = await verifyPassword(password, customer.password_hash);
      if (!valid) throw unauthorized('Invalid email/mobile or password');

      await run('UPDATE customers SET last_login_at = ?, updated_at = ? WHERE id = ?', [nowIso(), nowIso(), customer.id]);
    }

    const refreshed = (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [customer.id])) as CustomerRow;
    ok(res, { token: signCustomerToken(refreshed), ...(await customerBundle(refreshed)) });
  } catch (error) {
    next(error);
  }
});

customerAuthRouter.post('/reset-password', async (req: Request, res: Response, next) => {
  try {
    const email = normaliseEmail(req.body?.email);
    const newPassword = String(req.body?.newPassword ?? '');

    if (!isValidEmail(email)) throw badRequest('Please enter a valid email address');
    if (newPassword.length < 8) throw badRequest('New password must be at least 8 characters');

    const customer = await get<CustomerRow>(
      "SELECT * FROM customers WHERE LOWER(COALESCE(email, '')) = ? LIMIT 1",
      [email],
    );
    if (!customer) throw badRequest('No active verification code found — please request a new code');

    await consumeOtp(email, 'reset', req.body?.otp);
    const hash = await hashPassword(newPassword);
    await run(
      'UPDATE customers SET password_hash = ?, email_verified = 1, updated_at = ? WHERE id = ?',
      [hash, nowIso(), customer.id],
    );

    await logActivity({ entityType: 'customer', entityId: customer.id, action: 'customer_password_reset' });
    ok(res, { reset: true, message: 'Password updated. You can now sign in with your new password.' });
  } catch (error) {
    next(error);
  }
});

customerAuthRouter.get('/me', async (req: Request, res: Response, next) => {
  try {
    const customer = await requireCustomer(req);
    ok(res, await customerBundle(customer));
  } catch (error) {
    next(error);
  }
});

customerAuthRouter.patch('/me', async (req: Request, res: Response, next) => {
  try {
    const customer = await requireCustomer(req);
    const now = nowIso();
    const name = typeof req.body?.name === 'string' && req.body.name.trim().length >= 2 ? req.body.name.trim() : customer.name;
    const mobile = req.body?.mobile !== undefined ? normaliseMobile(req.body.mobile) : customer.mobile;
    if (mobile.length !== 10) throw badRequest('Please enter a valid 10-digit mobile number');

    let savedServicesJson = customer.saved_services_json ?? '[]';
    if (Array.isArray(req.body?.savedServiceIds)) {
      const cleaned = req.body.savedServiceIds
        .filter((s: unknown): s is string => typeof s === 'string' && s.length <= 120)
        .slice(0, 100);
      savedServicesJson = JSON.stringify(cleaned);
    }

    await run(
      'UPDATE customers SET name = ?, mobile = ?, saved_services_json = ?, updated_at = ? WHERE id = ?',
      [name, mobile, savedServicesJson, now, customer.id],
    );

    if (req.body?.addAddress) {
      const a = req.body.addAddress as Record<string, unknown>;
      const label = String(a.label ?? '').trim();
      const city = String(a.city ?? '').trim();
      const locality = String(a.locality ?? '').trim();
      const pinCode = String(a.pinCode ?? '').trim();
      const addressLine = String(a.addressLine ?? '').trim();
      if (!label || !locality || !/^\d{6}$/.test(pinCode) || !addressLine) {
        throw badRequest('Address requires label, locality, 6-digit PIN code, and street details');
      }
      await run(
        `INSERT INTO addresses (id, customer_id, label, city, locality, pin_code, address_line, is_default, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [newId('addr'), customer.id, label, city, locality, pinCode, addressLine, now],
      );
    }

    if (typeof req.body?.removeAddressId === 'string') {
      await run('DELETE FROM addresses WHERE id = ? AND customer_id = ?', [req.body.removeAddressId, customer.id]);
    }

    const refreshed = (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [customer.id])) as CustomerRow;
    ok(res, await customerBundle(refreshed));
  } catch (error) {
    next(error);
  }
});

customerAuthRouter.post('/change-password', async (req: Request, res: Response, next) => {
  try {
    const customer = await requireCustomer(req);
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    if (newPassword.length < 8) throw badRequest('New password must be at least 8 characters');

    if (customer.password_hash) {
      if (!currentPassword) throw badRequest('Current password is required');
      const valid = await verifyPassword(currentPassword, customer.password_hash);
      if (!valid) throw unauthorized('Current password is incorrect');
    }

    await run('UPDATE customers SET password_hash = ?, updated_at = ? WHERE id = ?', [
      await hashPassword(newPassword),
      nowIso(),
      customer.id,
    ]);
    ok(res, { updated: true });
  } catch (error) {
    next(error);
  }
});
