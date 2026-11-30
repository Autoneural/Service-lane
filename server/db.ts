import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DB_PATH } from './env';
import { SCHEMA_SQL } from './schema';

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec(SCHEMA_SQL);

export type Row = Record<string, unknown>;

/** Run a statement that does not return rows (INSERT/UPDATE/DELETE/DDL). */
export function run(sql: string, params: (string | number | null)[] = []): { changes: number; lastInsertRowid: number | bigint } {
  const result = db.prepare(sql).run(...params);
  return { changes: Number(result.changes), lastInsertRowid: result.lastInsertRowid };
}

/** Return the first matching row, or undefined. */
export function get<T = Row>(sql: string, params: (string | number | null)[] = []): T | undefined {
  return db.prepare(sql).get(...params) as T | undefined;
}

/** Return every matching row. */
export function all<T = Row>(sql: string, params: (string | number | null)[] = []): T[] {
  return db.prepare(sql).all(...params) as T[];
}

/** Wrap a function in an immediate transaction. */
export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN');
  try {
    const value = fn();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Parse a JSON column defensively. */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value === '') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function bool(value: unknown): boolean {
  return value === 1 || value === true || value === '1';
}