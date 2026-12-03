import crypto from 'node:crypto';
import type { Response } from 'express';

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

/**
 * Human-friendly reference like SL-BK-2612-4821. Callers that write into a
 * UNIQUE column should route through uniqueReference() so a random collision
 * degrades into a retry instead of an insert failure.
 */
export function reference(prefix: 'BK' | 'LD' | 'PY' | 'CU', seq?: number): string {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}`;
  const tail = seq ?? Math.floor(100000 + Math.random() * 900000);
  return `SL-${prefix}-${stamp}-${tail}`;
}

/** Retries reference() until isTaken() reports it is free. */
export function uniqueReference(
  prefix: 'BK' | 'LD' | 'PY' | 'CU',
  isTaken: (candidate: string) => boolean,
): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = reference(prefix, attempt === 0 ? undefined : 100000 + Math.floor(Math.random() * 900000));
    if (!isTaken(candidate)) return candidate;
  }
  return reference(prefix, Math.floor(1000000000 + Math.random() * 900000000));
}

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function toRupees(paise: number): number {
  return paise / 100;
}

export function formatINR(paise: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(toRupees(paise))}`;
}

export class HttpError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function badRequest(message: string, details?: unknown): HttpError {
  return new HttpError(400, message, details);
}

export function notFound(message = 'Resource not found'): HttpError {
  return new HttpError(404, message);
}

export function unauthorized(message = 'Unauthorized'): HttpError {
  return new HttpError(401, message);
}

export function forbidden(message = 'Forbidden'): HttpError {
  return new HttpError(403, message);
}

export function ok<T>(res: Response, body: T): void {
  res.status(200).json(body);
}

export function created<T>(res: Response, body: T): void {
  res.status(201).json(body);
}

/** Wrap an async route handler so thrown errors reach the Express error handler. */

/** HMAC SHA256Hex helper. */
export function hmacSha256Hex(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

/** Constant-time comparison of two hex/base64 strings. */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function startOfDay(date = new Date()): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}