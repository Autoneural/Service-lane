import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createClient, type Client } from '@libsql/client';
import { TURSO_AUTH_TOKEN, TURSO_DATABASE_URL, DB_PATH } from './env';
import { SCHEMA_SQL } from './schema';

export type Row = Record<string, unknown>;

/** True when the API is pointed at a hosted Turso database instead of a local file. */
export function isRemote(): boolean {
  return Boolean(TURSO_DATABASE_URL);
}

let localHandle: DatabaseSync | null = null;
let remoteHandle: Client | null = null;

function local(): DatabaseSync {
  if (localHandle) return localHandle;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const handle = new DatabaseSync(DB_PATH);
  handle.exec('PRAGMA journal_mode = WAL;');
  handle.exec('PRAGMA foreign_keys = ON;');
  handle.exec('PRAGMA busy_timeout = 5000;');
  handle.exec(SCHEMA_SQL);
  localHandle = handle;
  return handle;
}

function remote(): Client {
  if (remoteHandle) return remoteHandle;
  if (!TURSO_DATABASE_URL) throw new Error('TURSO_DATABASE_URL is required for a remote database');
  remoteHandle = createClient({ url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN || undefined });
  return remoteHandle;
}

/** libSQL returns 64-bit integers as bigint; SQLite returns them as numbers. */
function normalise(value: Row): Row {
  const out: Row = {};
  for (const [key, raw] of Object.entries(value)) out[key] = typeof raw === 'bigint' ? Number(raw) : raw;
  return out;
}

/** Runs a statement that returns no rows. */
export async function run(sql: string, args: (string | number | null)[] = []): Promise<{ changes: number; lastInsertRowid: number }> {
  if (!isRemote()) {
    const result = local().prepare(sql).run(...args);
    return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
  }
  const result = await remote().execute({ sql, args });
  return { changes: result.rowsAffected, lastInsertRowid: Number(result.lastInsertRowid ?? 0) };
}

/** Returns the first matching row, or undefined. */
export async function get<T = Row>(sql: string, args: (string | number | null)[] = []): Promise<T | undefined> {
  if (!isRemote()) return local().prepare(sql).get(...args) as T | undefined;
  const result = await remote().execute({ sql, args });
  const row = result.rows[0];
  return row === undefined ? undefined : (normalise(row as unknown as Row) as T);
}

/** Returns every matching row. */
export async function all<T = Row>(sql: string, args: (string | number | null)[] = []): Promise<T[]> {
  if (!isRemote()) return local().prepare(sql).all(...args) as T[];
  const result = await remote().execute({ sql, args });
  return result.rows.map((row) => normalise(row as unknown as Row)) as T[];
}

/** Creates the schema in a fresh hosted database. */
export async function ensureSchema(): Promise<void> {
  if (!isRemote()) return;
  await remote().executeMultiple(SCHEMA_SQL);
}

/** Parses a JSON text column, falling back when it is null or malformed. */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value === '') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
