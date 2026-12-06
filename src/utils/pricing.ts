import type { BookingModel } from '../types';

export interface PackageOption {
  value: 'Standard Scope' | 'Intensive / Deep Scope' | 'Multi-Unit Bundle';
  label: string;
  multiplier: number;
  note: string;
}

export const FIXED_PACKAGE_OPTIONS: PackageOption[] = [
  { value: 'Standard Scope', label: 'Standard Scope', multiplier: 1, note: '1 unit · standard checklist' },
  {
    value: 'Intensive / Deep Scope',
    label: 'Intensive / Deep Scope',
    multiplier: 1.35,
    note: 'Extended deep detailing & priority support',
  },
  {
    value: 'Multi-Unit Bundle',
    label: 'Multi-Unit Bundle (2 Units · Save 10%)',
    multiplier: 1.8,
    note: 'Covers 2 units at 10% bundle savings',
  },
];

export interface DurationOption {
  value: '45–60 minutes' | '2 hours' | '3 hours' | '4 hours';
  label: string;
  multiplier: number;
}

export const SUBSCRIPTION_DURATION_OPTIONS: DurationOption[] = [
  { value: '45–60 minutes', label: '45–60 minutes', multiplier: 1 },
  { value: '2 hours', label: '2 hours', multiplier: 1.75 },
  { value: '3 hours', label: '3 hours', multiplier: 2.4 },
  { value: '4 hours', label: '4 hours', multiplier: 3 },
];

export function resolveConfiguredUnitPrice(
  baseRupees: number | undefined,
  bookingModel: BookingModel,
  packageVariant?: string,
  durationHours?: string,
): number | undefined {
  if (typeof baseRupees !== 'number' || bookingModel === 'quote') return undefined;
  if (bookingModel === 'fixed') {
    const pkg = FIXED_PACKAGE_OPTIONS.find((p) => p.value === packageVariant);
    return Math.round(baseRupees * (pkg?.multiplier ?? 1));
  }
  if (bookingModel === 'subscription') {
    const dur = SUBSCRIPTION_DURATION_OPTIONS.find((d) => d.value === durationHours);
    return Math.round(baseRupees * (dur?.multiplier ?? 1));
  }
  return baseRupees;
}
