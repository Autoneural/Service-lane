import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { get } from './db';
import { JWT_EXPIRES_IN, JWT_SECRET } from './env';
import { HttpError, forbidden, unauthorized } from './util';

export type Role = 'owner' | 'admin' | 'manager' | 'support';

export interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: Role;
  is_active: number;
  created_at: string;
  last_login_at: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

const ROLE_WEIGHT: Record<Role, number> = { owner: 4, admin: 3, manager: 2, support: 1 };

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): AuthUser {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string; email: string; role: Role; name: string };
    return { id: payload.sub, email: payload.email, role: payload.role, name: payload.name };
  } catch {
    throw unauthorized('Invalid or expired token');
  }
}

/** Attaches req.user when a valid Bearer token is present. Never rejects. */
export function attachUser(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    if (token) {
      try {
        req.user = verifyToken(token);
        const row = get<UserRow>('SELECT id, email, name, role, is_active FROM users WHERE id = ?', [req.user.id]);
        if (!row || row.is_active !== 1) {
          req.user = undefined;
        } else {
          req.user = { id: row.id, email: row.email, name: row.name, role: row.role };
        }
      } catch {
        req.user = undefined;
      }
    }
  }
  next();
}

/** Requires a logged-in staff user. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(unauthorized());
    return;
  }
  next();
}

/** Session probe: resolves the caller without failing when no token is present. */
export function optionalAuth(_req: Request, _res: Response, next: NextFunction): void {
  next();
}

/** Requires a staff user whose role rank is at least minRole. */
export function requireRole(minRole: Role) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(unauthorized());
      return;
    }
    if (ROLE_WEIGHT[req.user.role] < ROLE_WEIGHT[minRole]) {
      next(forbidden(`Requires ${minRole} role or higher`));
      return;
    }
    next();
  };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
      rawBody?: string;
    }
  }
}

export { HttpError };