import { all, get, run } from './db';
import { nowIso } from './util';
import { DEFAULT_TAX_PERCENT, RAZORPAY_KEY_ID, STORE_NAME } from './env';
import { paymentMode } from './razorpay';
import { CURRENCY } from './env';

interface SettingRow {
  key: string;
  value: string;
}

const DEFAULTS: Record<string, string> = {
  storeName: STORE_NAME,
  supportEmail: 'care@servicelane.in',
  supportPhone: '+91 80 4000 1000',
  taxPercent: String(DEFAULT_TAX_PERCENT),
  currency: CURRENCY,
  serviceableCities: '["Bengaluru","Mumbai","Delhi NCR","Hyderabad","Pune","Chennai","Kolkata"]',
  minOrderPaise: '0',
  codEnabled: '1',
  onlinePaymentsEnabled: '1',
};

const cache = new Map<string, string>();

export function getSetting(key: string, fallback = ''): string {
  if (cache.has(key)) return cache.get(key) as string;
  const row = get<SettingRow>('SELECT value FROM settings WHERE key = ?', [key]);
  const value = row ? row.value : (DEFAULTS[key] ?? fallback);
  cache.set(key, value);
  return value;
}

export function setSetting(key: string, value: string): void {
  run('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at', [
    key,
    value,
    nowIso(),
  ]);
  cache.set(key, value);
}

export function allSettings(): Record<string, string> {
  const rows = all<SettingRow>('SELECT key, value FROM settings');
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
  return {
    storeName: getSetting('storeName', STORE_NAME),
    supportEmail: getSetting('supportEmail'),
    supportPhone: getSetting('supportPhone'),
    currency: getSetting('currency', CURRENCY),
    taxPercent: taxPercent(),
    paymentMode: paymentMode(),
    razorpayKeyId: RAZORPAY_KEY_ID && !RAZORPAY_KEY_ID.startsWith('MY_') ? RAZORPAY_KEY_ID : '',
    onlinePaymentsEnabled: onlinePaymentsEnabled(),
    codEnabled: codEnabled(),
  };
}