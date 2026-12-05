import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import { createClient, type Client } from '@libsql/client';
import { DATABASE_URL, TURSO_AUTH_TOKEN, TURSO_DATABASE_URL, DB_PATH } from './env';
import { SCHEMA_SQL } from './schema';

export type Row = Record<string, unknown>;

export type Driver = 'sqlite' | 'libsql' | 'postgres';

export function driver(): Driver {
  if (DATABASE_URL) return 'postgres';
  if (TURSO_DATABASE_URL) return 'libsql';
  return 'sqlite';
}

export function isRemote(): boolean {
  return driver() !== 'sqlite';
}

let sqliteHandle: DatabaseSync | null = null;
let pool: pg.Pool | null = null;
let libsqlClient: Client | null = null;

const CUSTOMER_COLUMNS: Array<{ name: string; sql: string }> = [
  { name: 'password_hash', sql: 'TEXT' },
  { name: 'email_verified', sql: 'INTEGER NOT NULL DEFAULT 0' },
  { name: 'saved_services_json', sql: "TEXT NOT NULL DEFAULT '[]'" },
  { name: 'last_login_at', sql: 'TEXT' },
];

function sqlite(): DatabaseSync {
  if (sqliteHandle) return sqliteHandle;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const handle = new DatabaseSync(DB_PATH);
  handle.exec('PRAGMA journal_mode = WAL;');
  handle.exec('PRAGMA foreign_keys = ON;');
  handle.exec('PRAGMA busy_timeout = 5000;');
  handle.exec(SCHEMA_SQL);
  const existing = new Set(
    (handle.prepare('PRAGMA table_info(customers)').all() as Array<{ name: string }>).map((c) => c.name),
  );
  for (const col of CUSTOMER_COLUMNS) {
    if (!existing.has(col.name)) {
      handle.exec(`ALTER TABLE customers ADD COLUMN ${col.name} ${col.sql}`);
    }
  }
  sqliteHandle = handle;
  return sqliteHandle;
}

function libsql(): Client {
  if (libsqlClient) return libsqlClient;
  if (!TURSO_DATABASE_URL) throw new Error('TURSO_DATABASE_URL is required for the libsql driver');
  libsqlClient = createClient({
    url: TURSO_DATABASE_URL,
    authToken: TURSO_AUTH_TOKEN || undefined,
  });
  return libsqlClient;
}

function postgres(): pg.Pool {
  if (pool) return pool;
  if (!DATABASE_URL) throw new Error('DATABASE_URL is required for the Postgres driver');
  pool = new pg.Pool({
    connectionString: DATABASE_URL,
    max: 4,
    // Managed Postgres instances suspend when idle; waking one can take
    // several seconds, so tolerate a slow first connection.
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 30_000,
    ssl: DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
  });
  return pool;
}

/** SQLite and libSQL use positional `?`; Postgres numbers them $1..$n. */
function placeholders(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

/** Postgres reports aggregates and bigints as strings; keep numeric columns numeric. */
function normalise(value: Row): Row {
  const out: Row = {};
  for (const [key, raw] of Object.entries(value)) {
    out[key] = typeof raw === 'bigint' ? Number(raw) : raw;
  }
  return out;
}

/** Runs a statement that returns no rows. */
export async function run(sql: string, args: (string | number | null)[] = []): Promise<{ changes: number; lastInsertRowid: number }> {
  const mode = driver();
  if (mode === 'sqlite') {
    const result = sqlite().prepare(sql).run(...args);
    return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
  }
  if (mode === 'libsql') {
    const result = await libsql().execute({ sql, args });
    return { changes: Number(result.rowsAffected), lastInsertRowid: 0 };
  }
  const result = await postgres().query(placeholders(sql), args);
  return { changes: Number(result.rowCount ?? 0), lastInsertRowid: 0 };
}

/** Returns the first matching row, or undefined. */
export async function get<T = Row>(sql: string, args: (string | number | null)[] = []): Promise<T | undefined> {
  const mode = driver();
  if (mode === 'sqlite') return sqlite().prepare(sql).get(...args) as T | undefined;
  if (mode === 'libsql') {
    const result = await libsql().execute({ sql, args });
    return result.rows[0] === undefined ? undefined : (normalise(result.rows[0] as Row) as T);
  }
  const result = await postgres().query(placeholders(sql), args);
  return result.rows[0] === undefined ? undefined : (normalise(result.rows[0]) as T);
}

/** Returns every matching row. */
export async function all<T = Row>(sql: string, args: (string | number | null)[] = []): Promise<T[]> {
  const mode = driver();
  if (mode === 'sqlite') return sqlite().prepare(sql).all(...args) as T[];
  if (mode === 'libsql') {
    const result = await libsql().execute({ sql, args });
    return result.rows.map((row) => normalise(row as Row)) as T[];
  }
  const result = await postgres().query(placeholders(sql), args);
  return result.rows.map((row) => normalise(row)) as T[];
}

/** Creates the schema on a managed instance. Local SQLite creates it inline. */
export async function ensureSchema(): Promise<void> {
  const mode = driver();
  if (mode === 'postgres') {
    await postgres().query(SCHEMA_SQL);
    for (const col of CUSTOMER_COLUMNS) {
      await postgres().query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS ${col.name} ${col.sql}`);
    }
  } else if (mode === 'libsql') {
    await libsql().executeMultiple(SCHEMA_SQL);
    for (const col of CUSTOMER_COLUMNS) {
      try {
        await libsql().execute(`ALTER TABLE customers ADD COLUMN ${col.name} ${col.sql}`);
      } catch {
        // Column already exists on libSQL.
      }
    }
  }
}

/** Closes pooled connections so a serverless instance can exit cleanly. */
export async function closeDb(): Promise<void> {
  if (pool) await pool.end();
  pool = null;
  if (libsqlClient) libsqlClient.close();
  libsqlClient = null;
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