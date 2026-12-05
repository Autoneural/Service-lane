import { all, run } from './db';
import { nowIso } from './util';
import { CURRENCY, DEFAULT_TAX_PERCENT, RAZORPAY_KEY_ID, STORE_NAME } from './env';
import { paymentMode } from './razorpay';

interface SettingRow {
  key: string;
  value: string;
}

const DEFAULTS: Record<string, string> = {
  storeName: STORE_NAME,
  supportEmail: 'official.servicelane15@gmail.com',
  supportPhone: '+91 74391 19231',
  taxPercent: String(DEFAULT_TAX_PERCENT),
  currency: CURRENCY,
  serviceableCities: '["Bengaluru","Mumbai","Delhi NCR","Hyderabad","Pune","Chennai","Kolkata"]',
  minOrderPaise: '0',
  codEnabled: '1',
  onlinePaymentsEnabled: '1',
};

const cache = new Map<string, string>();

/**
 * Reads every stored setting into memory. Settings are read on nearly every
 * request but written rarely, so one warm-up query keeps the read path sync.
 */
export async function loadSettings(): Promise<void> {
  const rows = await all<SettingRow>('SELECT key, value FROM settings');
  cache.clear();
  for (const row of rows) cache.set(row.key, row.value);
}

export function getSetting(key: string, fallback = ''): string {
  const stored = cache.get(key);
  if (stored !== undefined) return stored;
  return DEFAULTS[key] ?? fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await run('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', [
    key,
    value,
    nowIso(),
  ]);
  cache.set(key, value);
}

export async function allSettings(): Promise<Record<string, string>> {
  const rows = await all<SettingRow>('SELECT key, value FROM settings');
  const map: Record<string, string> = { ...DEFAULTS };
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export function taxPercent(): number {
  const value = Number(getSetting('taxPercent', String(DEFAULT_TAX_PERCENT)));
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function onlinePaymentsEnabled(): boolean {
  return getSetting('onlinePaymentsEnabled', '1') !== '0';
}

export function codEnabled(): boolean {
  return getSetting('codEnabled', '1') !== '0';
}

/** Public configuration payload consumed by the storefront. */
export function publicConfig() {
  const mode = paymentMode();
  return {
    storeName: getSetting('storeName', STORE_NAME),
    supportEmail: getSetting('supportEmail'),
    supportPhone: getSetting('supportPhone'),
    currency: getSetting('currency', CURRENCY),
    taxPercent: taxPercent(),
    paymentMode: mode,
    razorpayKeyId: mode === 'live' ? RAZORPAY_KEY_ID : '',
    onlinePaymentsEnabled: onlinePaymentsEnabled(),
    codEnabled: codEnabled(),
    serviceableCities: parseCities(),
  };
}

function parseCities(): string[] {
  try {
    const parsed = JSON.parse(getSetting('serviceableCities', '[]')) as unknown;
    return Array.isArray(parsed) ? parsed.filter((city): city is string => typeof city === 'string') : [];
  } catch {
    return [];
  }
}