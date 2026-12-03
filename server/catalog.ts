import { ALL_SERVICES, SERVICE_CATEGORIES, getCategoryBySlug, getServiceBySlug } from '../src/data/catalog';
import { SAMPLE_CITIES } from '../src/data/demoData';
import type { BookingModel, ServiceCategory, ServiceItem } from '../src/types';
import { all } from './db';
import { toPaise } from './util';

/**
 * The public catalogue is defined in src/data/catalog.ts (typed, reviewed copy).
 * The API layers admin-managed price overrides on top so pricing can be tuned
 * from the admin panel without a redeploy.
 */

export interface EffectiveService extends ServiceItem {
  /** Price in paise after overrides; undefined when the service is quote-only. */
  effectivePricePaise: number | null;
  isActive: boolean;
  overridden: boolean;
}

interface OverrideRow {
  slug: string;
  demo_price: number | null;
  price_label: string | null;
  is_active: number;
}

const cachedOverrides = new Map<string, OverrideRow>();
let cacheStamp = 0;

/** Price overrides are read on nearly every catalogue request but written rarely. */
export async function loadServiceOverrides(): Promise<void> {
  const rows = await all<OverrideRow>('SELECT slug, demo_price, price_label, is_active FROM service_overrides');
  cachedOverrides.clear();
  for (const row of rows) cachedOverrides.set(row.slug, row);
  cacheStamp = Date.now();
}

/** Drops the cached overrides. Called after an admin edits a price. */
export async function invalidateServiceOverrides(): Promise<void> {
  await loadServiceOverrides();
}

function overrides(): Map<string, OverrideRow> {
  if (Date.now() - cacheStamp > 30000) void loadServiceOverrides();
  return cachedOverrides;
}

export function toEffective(service: ServiceItem): EffectiveService {
  const override = overrides().get(service.slug);
  if (override && override.is_active === 0) {
    return { ...service, effectivePricePaise: null, isActive: false, overridden: true };
  }
  if (override && typeof override.demo_price === 'number') {
    return { ...service, effectivePricePaise: override.demo_price, isActive: true, overridden: true };
  }
  return {
    ...service,
    effectivePricePaise: service.demoPrice === undefined ? null : toPaise(service.demoPrice),
    isActive: true,
    overridden: false,
  };
}

export function listServices(): EffectiveService[] {
  return ALL_SERVICES.map(toEffective);
}

export function findService(slug: string): EffectiveService | undefined {
  const base = getServiceBySlug(slug);
  return base ? toEffective(base) : undefined;
}

/** Effective price in paise for a service slug, or null when it is quote/unpriced. */
export function pricePaiseForSlug(slug: string): number | null {
  return findService(slug)?.effectivePricePaise ?? null;
}

export function isQuoteModel(model: BookingModel): boolean {
  return model === 'quote';
}

/** Full catalogue with overrides applied — used by the admin services screen. */
export function catalogWithOverrides(): ServiceCategory[] {
  return SERVICE_CATEGORIES.map((category) => ({
    ...category,
    subcategories: category.subcategories.map((sub) => ({
      ...sub,
      services: sub.services.map(toEffective),
    })),
  }));
}

export function findCategory(slug: string): ServiceCategory | undefined {
  return getCategoryBySlug(slug);
}

export { SAMPLE_CITIES };

export const SERVICE_COUNT = ALL_SERVICES.length;