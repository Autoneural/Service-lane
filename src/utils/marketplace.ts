import { ALL_SERVICES, SERVICE_CATEGORIES } from '../data/catalog';
export {
  FIXED_PACKAGE_OPTIONS,
  SUBSCRIPTION_DURATION_OPTIONS,
  resolveConfiguredUnitPrice,
} from './pricing';
import {
  BookingModel,
  CartItem,
  CategorySlug,
  ConstructionQuoteFormData,
  CustomCleaningFormData,
  ServiceCategory,
  ServiceItem,
} from '../types';

export interface SearchFilterOptions {
  categorySlug?: CategorySlug | 'all';
  bookingModel?: BookingModel | 'all';
  subcategoryId?: string | 'all';
}

export interface SearchResults {
  services: ServiceItem[];
  categories: ServiceCategory[];
  suggestions: string[];
}

const POPULAR_SUGGESTIONS = [
  'AC repair',
  'Bathroom cleaning',
  'Sofa cleaning',
  'Washing machine repair',
  'Electrician',
  'Plumber',
  'Home renovation',
  'Bungalow deep cleaning',
  'Full home painting',
  'Pest control',
];

const SYNONYM_MAP: Record<string, string[]> = {
  ac: ['air conditioner', 'cooling', 'split', 'window', 'foam-jet'],
  fridge: ['refrigerator'],
  plumber: ['plumbing', 'tap', 'toilet', 'basin', 'drain', 'water', 'shower'],
  electrician: ['electrical', 'switch', 'fan', 'light', 'wiring', 'inverter', 'cctv'],
  carpenter: ['carpentry', 'door', 'lock', 'furniture', 'ikea', 'wardrobe', 'shelf'],
  renovation: ['construction', 'remodel', 'kitchen renovation', 'bathroom renovation'],
  cleaning: ['deep cleaning', 'bathroom', 'kitchen', 'sofa', 'carpet', 'bungalow'],
  repair: ['check-up', 'troubleshooting', 'diagnosis', 'leak', 'servicing'],
};

function expandTerms(rawQuery: string): string[] {
  const tokens = rawQuery
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const expanded: string[] = [];
  for (const token of tokens) {
    expanded.push(token);
    if (SYNONYM_MAP[token]) {
      expanded.push(...SYNONYM_MAP[token]);
    }
  }
  return Array.from(new Set(expanded));
}

export function searchCatalog(
  query: string,
  filters: SearchFilterOptions = {},
): SearchResults {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const categoryFilter = filters.categorySlug && filters.categorySlug !== 'all' ? filters.categorySlug : null;
  const modelFilter = filters.bookingModel && filters.bookingModel !== 'all' ? filters.bookingModel : null;
  const subFilter = filters.subcategoryId && filters.subcategoryId !== 'all' ? filters.subcategoryId : null;

  const matchingCategories = SERVICE_CATEGORIES.filter((cat) => {
    if (categoryFilter && cat.slug !== categoryFilter) return false;
    if (!normalized) return true;
    const haystack = `${cat.name} ${cat.shortName} ${cat.description}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t) || (SYNONYM_MAP[t]?.some((syn) => haystack.includes(syn)) ?? false));
  });

  const scoredServices: { service: ServiceItem; score: number }[] = [];

  for (const service of ALL_SERVICES) {
    if (categoryFilter && service.categorySlug !== categoryFilter) continue;
    if (modelFilter && service.bookingModel !== modelFilter) continue;
    if (subFilter && service.subcategoryId !== subFilter) continue;

    if (!normalized) {
      scoredServices.push({ service, score: service.popular ? 10 : 1 });
      continue;
    }

    const catObj = SERVICE_CATEGORIES.find((c) => c.slug === service.categorySlug);
    const nameLower = service.name.toLowerCase();
    const subLower = service.subcategoryName.toLowerCase();
    const catLower = `${catObj?.name ?? ''} ${catObj?.shortName ?? ''}`.toLowerCase();
    const descLower = service.shortDescription.toLowerCase();
    const combined = `${nameLower} ${subLower} ${catLower} ${descLower}`;

    let score = 0;

    if (nameLower === normalized) score += 100;
    else if (nameLower.includes(normalized)) score += 60;
    else if (subLower.includes(normalized)) score += 40;
    else if (catLower.includes(normalized)) score += 30;

    let allTokensMatch = true;
    for (const token of tokens) {
      const tokenSynonyms = expandTerms(token);
      const tokenMatched = tokenSynonyms.some((term) => combined.includes(term));
      if (!tokenMatched) {
        allTokensMatch = false;
        break;
      }
      if (nameLower.includes(token)) score += 18;
      else if (subLower.includes(token)) score += 10;
      else if (catLower.includes(token)) score += 6;
      else score += 4;
    }

    if (allTokensMatch && score > 0) {
      if (service.popular) score += 5;
      scoredServices.push({ service, score });
    }
  }

  scoredServices.sort((a, b) => b.score - a.score || a.service.name.localeCompare(b.service.name));

  const suggestions = normalized
    ? POPULAR_SUGGESTIONS.filter((s) => s.toLowerCase().includes(normalized)).slice(0, 6)
    : POPULAR_SUGGESTIONS.slice(0, 8);

  return {
    services: scoredServices.map((s) => s.service),
    categories: matchingCategories,
    suggestions,
  };
}

export interface CartTotals {
  itemCount: number;
  totalQuantity: number;
  demoSubtotal: number;
  pricedItemsCount: number;
  unpricedItemsCount: number;
  hasDiagnosticItems: boolean;
  hasSubscriptionItems: boolean;
}

export function calculateCartTotals(items: CartItem[]): CartTotals {
  let totalQuantity = 0;
  let demoSubtotal = 0;
  let pricedItemsCount = 0;
  let unpricedItemsCount = 0;
  let hasDiagnosticItems = false;
  let hasSubscriptionItems = false;

  for (const item of items) {
    const qty = Math.max(1, item.quantity);
    totalQuantity += qty;
    if (item.bookingModel === 'diagnostic') hasDiagnosticItems = true;
    if (item.bookingModel === 'subscription') hasSubscriptionItems = true;

    if (typeof item.demoPrice === 'number' && item.demoPrice > 0) {
      const visitsMultiplier = item.bookingModel === 'subscription' && item.visitsCount ? item.visitsCount : 1;
      demoSubtotal += item.demoPrice * qty * visitsMultiplier;
      pricedItemsCount += 1;
    } else {
      unpricedItemsCount += 1;
    }
  }

  return {
    itemCount: items.length,
    totalQuantity,
    demoSubtotal,
    pricedItemsCount,
    unpricedItemsCount,
    hasDiagnosticItems,
    hasSubscriptionItems,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPaiseINR(paise: number): string {
  const hasFraction = Math.abs(Math.round(paise) % 100) !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(Math.round(paise) / 100);
}

export function generateReferenceId(prefix: 'BK' | 'CC' | 'CR'): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SL-${prefix}-${y}${m}-${rand}`;
}

export function isValidIndianMobile(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidPinCode(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}

export function validateCustomCleaningStep(
  step: number,
  data: CustomCleaningFormData,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 1) {
    if (!data.fullName.trim() || data.fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name.';
    }
    if (!isValidIndianMobile(data.mobile)) {
      errors.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (!isValidEmail(data.email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!data.city.trim()) {
      errors.city = 'City is required.';
    }
    if (!data.locality.trim()) {
      errors.locality = 'Locality or area is required.';
    }
    if (!isValidPinCode(data.pinCode)) {
      errors.pinCode = 'Enter a valid 6-digit PIN code.';
    }
    if (!data.propertyAddress.trim() || data.propertyAddress.trim().length < 6) {
      errors.propertyAddress = 'Please enter the property address.';
    }
  } else if (step === 2) {
    if (!data.propertyType.trim()) {
      errors.propertyType = 'Select a property type.';
    }
    const area = Number(data.approxAreaSqFt);
    if (!data.approxAreaSqFt.trim() || Number.isNaN(area) || area < 100) {
      errors.approxAreaSqFt = 'Enter approximate property area in sq. ft. (minimum 100).';
    }
    if (!data.floors.trim() || Number(data.floors) < 1) {
      errors.floors = 'Enter at least 1 floor.';
    }
    if (data.bedrooms.trim() === '' || Number(data.bedrooms) < 0) {
      errors.bedrooms = 'Enter number of bedrooms (0 or more).';
    }
    if (!data.bathrooms.trim() || Number(data.bathrooms) < 1) {
      errors.bathrooms = 'Enter at least 1 bathroom.';
    }
  } else if (step === 3) {
    if (data.cleaningRequirements.length === 0) {
      errors.cleaningRequirements = 'Select at least one cleaning requirement.';
    }
  } else if (step === 5) {
    if (!data.preferredDate.trim()) {
      errors.preferredDate = 'Choose a preferred service date.';
    }
    if (!data.preferredTime.trim()) {
      errors.preferredTime = 'Choose a preferred time slot.';
    }
  }

  return errors;
}

export function validateConstructionForm(
  data: ConstructionQuoteFormData,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!data.fullName.trim() || data.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!isValidIndianMobile(data.mobile)) {
    errors.mobile = 'Enter a valid 10-digit mobile number.';
  }
  if (!isValidEmail(data.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!data.projectLocation.trim() || data.projectLocation.trim().length < 3) {
    errors.projectLocation = 'Enter the city and locality of the project.';
  }
  if (!data.propertyType.trim()) {
    errors.propertyType = 'Select a property type.';
  }
  if (!data.projectType.trim()) {
    errors.projectType = 'Select a project type.';
  }
  if (!data.approxAreaSqFt.trim() || Number(data.approxAreaSqFt) < 50) {
    errors.approxAreaSqFt = 'Enter approximate area in sq. ft.';
  }
  if (!data.currentCondition.trim()) {
    errors.currentCondition = 'Select current property condition.';
  }
  if (!data.workDescription.trim() || data.workDescription.trim().length < 15) {
    errors.workDescription = 'Please describe the required work (at least 15 characters).';
  }
  if (!data.budgetRange.trim()) {
    errors.budgetRange = 'Select an estimated budget range.';
  }
  if (!data.expectedStartDate.trim()) {
    errors.expectedStartDate = 'Select an expected starting date.';
  }
  if (!data.expectedTimeline.trim()) {
    errors.expectedTimeline = 'Select an expected completion timeline.';
  }

  return errors;
}

export interface CheckoutFormInput {
  customerName: string;
  mobile: string;
  email: string;
  address: string;
  locality: string;
  city: string;
  pinCode: string;
}

export function validateCheckoutForm(data: CheckoutFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!data.customerName.trim() || data.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name.';
  }
  if (!isValidIndianMobile(data.mobile)) {
    errors.mobile = 'Enter a valid 10-digit mobile number.';
  }
  if (!isValidEmail(data.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!data.address.trim() || data.address.trim().length < 10) {
    errors.address = 'Enter your house/flat no., building, and street address (min 10 characters).';
  }
  if (!data.locality.trim() || data.locality.trim().length < 2) {
    errors.locality = 'Enter your locality or neighbourhood.';
  }
  if (!data.city.trim()) {
    errors.city = 'City is required.';
  }
  if (!isValidPinCode(data.pinCode)) {
    errors.pinCode = 'Enter a valid 6-digit PIN code.';
  }
  return errors;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateMediaUpload(
  file: { name: string; type: string; size: number },
  allowVideo = true,
): { valid: boolean; error?: string; isVideo: boolean } {
  const lowerType = file.type.toLowerCase();
  const isImage = ALLOWED_IMAGE_TYPES.includes(lowerType) || /\.(jpe?g|png|webp)$/i.test(file.name);
  const isVideo = ALLOWED_VIDEO_TYPES.includes(lowerType) || /\.(mp4|webm|mov)$/i.test(file.name);

  if (!isImage && (!allowVideo || !isVideo)) {
    return {
      valid: false,
      isVideo: false,
      error: allowVideo
        ? `"${file.name}" is not supported. Upload JPG, JPEG, PNG, WebP images or MP4/WebM videos.`
        : `"${file.name}" is not supported. Upload JPG, JPEG, PNG, or WebP images.`,
    };
  }

  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      isVideo: false,
      error: `"${file.name}" exceeds the 10 MB image limit.`,
    };
  }

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    return {
      valid: false,
      isVideo: true,
      error: `"${file.name}" exceeds the 25 MB video limit.`,
    };
  }

  return { valid: true, isVideo };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
