import { ALL_SERVICES, SERVICE_CATEGORIES, getServiceBySlug } from '../src/data/catalog';
import { SERVICEABLE_CITIES } from '../src/data/storefrontData';
import type { ServiceCategory, ServiceItem } from '../src/types';
import { all } from './db';
import { toPaise } from './util';

export interface EffectiveService extends ServiceItem {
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

export async function loadServiceOverrides(): Promise<void> {
  const rows = await all<OverrideRow>('SELECT slug, demo_price, price_label, is_active FROM service_overrides');
  cachedOverrides.clear();
  for (const row of rows) cachedOverrides.set(row.slug, row);
  cacheStamp = Date.now();
}

export async function invalidateServiceOverrides(): Promise<void> {
  await loadServiceOverrides();
}

function overrides(): Map<string, OverrideRow> {
  if (Date.now() - cacheStamp > 30000) void loadServiceOverrides();
  return cachedOverrides;
}

export function toEffective(service: ServiceItem): EffectiveService {
  const override = overrides().get(service.slug);
  if (override) {
    const customLabel = override.price_label?.trim() ? override.price_label.trim() : service.priceLabel;
    if (override.is_active === 0) {
      return { ...service, priceLabel: customLabel, effectivePricePaise: null, isActive: false, overridden: true };
    }
    if (typeof override.demo_price === 'number') {
      return { ...service, priceLabel: customLabel, effectivePricePaise: override.demo_price, isActive: true, overridden: true };
    }
    if (override.price_label?.trim()) {
      return {
        ...service,
        priceLabel: customLabel,
        effectivePricePaise: service.demoPrice === undefined ? null : toPaise(service.demoPrice),
        isActive: true,
        overridden: true,
      };
    }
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

export function catalogWithOverrides(): ServiceCategory[] {
  return SERVICE_CATEGORIES.map((category) => ({
    ...category,
    subcategories: category.subcategories.map((sub) => ({
      ...sub,
      services: sub.services.map(toEffective),
    })),
  }));
}
export { SERVICEABLE_CITIES };
