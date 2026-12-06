import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SERVICES, SERVICE_CATEGORIES } from '../data/catalog';
import {
  calculateCartTotals,
  generateReferenceId,
  resolveConfiguredUnitPrice,
  searchCatalog,
  validateCheckoutForm,
  validateConstructionForm,
  validateCustomCleaningStep,
  validateMediaUpload,
} from './marketplace';
import { CartItem, ConstructionQuoteFormData, CustomCleaningFormData } from '../types';

test('catalog includes all 8 categories and complete service inventory', () => {
  assert.equal(SERVICE_CATEGORIES.length, 8);
  const slugs = SERVICE_CATEGORIES.map((c) => c.slug);
  assert.deepEqual(slugs, [
    'appliance-repair',
    'cleaning-pest',
    'instant-help',
    'electrician',
    'plumber',
    'carpenter',
    'painting-walls',
    'construction-renovation',
  ]);

  const counts = Object.fromEntries(
    SERVICE_CATEGORIES.map((cat) => [
      cat.slug,
      cat.subcategories.reduce((acc, sub) => acc + sub.services.length, 0),
    ]),
  );

  assert.equal(counts['appliance-repair'], 65);
  assert.equal(counts['cleaning-pest'], 78);
  assert.equal(counts['instant-help'], 16);
  assert.equal(counts['electrician'], 48);
  assert.equal(counts['plumber'], 37);
  assert.equal(counts['carpenter'], 45);
  assert.equal(counts['painting-walls'], 39);
  assert.equal(counts['construction-renovation'], 14);
  assert.equal(ALL_SERVICES.length, 342);

  const uniqueSlugs = new Set(ALL_SERVICES.map((s) => s.slug));
  assert.equal(uniqueSlugs.size, ALL_SERVICES.length);
});

test('searchCatalog finds key examples accurately', () => {
  const queries = [
    'AC repair',
    'Bathroom cleaning',
    'Sofa cleaning',
    'Washing machine repair',
    'Electrician',
    'Plumber',
    'Home renovation',
    'Bungalow deep cleaning',
    'Monthly housekeeping',
  ];

  for (const q of queries) {
    const res = searchCatalog(q);
    assert.ok(res.services.length > 0, `Expected results for query "${q}"`);
  }
  const monthly = searchCatalog('Monthly housekeeping').services.find(
    (s) => s.slug === 'instant-help-subscription-plans-monthly-housekeeping',
  );
  assert.ok(monthly);
  assert.equal(monthly.demoPrice, 3299);
  assert.equal(monthly.bookingModel, 'fixed');

  const empty = searchCatalog('zzzz-nonexistent-service-xyz');
  assert.equal(empty.services.length, 0);
});

test('calculateCartTotals computes demo prices and subscription visit multipliers accurately', () => {
  const sampleItems: CartItem[] = [
    {
      cartItemId: 'c1',
      serviceId: 's1',
      serviceSlug: 'foam-jet',
      serviceName: 'Foam-jet AC servicing',
      categorySlug: 'appliance-repair',
      subcategoryName: 'Air Conditioner Services',
      bookingModel: 'fixed',
      quantity: 2,
      demoPrice: 599,
      priceLabel: '₹599',
      preferredDate: '2026-12-01',
      preferredSlot: '10:00 AM – 12:00 PM',
      location: { city: 'Bengaluru', locality: 'Indiranagar', pinCode: '560038' },
    },
    {
      cartItemId: 'c2',
      serviceId: 's2',
      serviceSlug: 'weekly-housekeeping',
      serviceName: 'Weekly housekeeping',
      categorySlug: 'instant-help',
      subcategoryName: 'Subscription Plans',
      bookingModel: 'subscription',
      quantity: 1,
      visitsCount: 4,
      demoPrice: 250,
      priceLabel: '₹250',
      preferredDate: '2026-12-02',
      preferredSlot: '08:00 AM – 10:00 AM',
      location: { city: 'Bengaluru', locality: 'Indiranagar', pinCode: '560038' },
    },
    {
      cartItemId: 'c3',
      serviceId: 's3',
      serviceSlug: 'custom-room',
      serviceName: 'Marble polishing',
      categorySlug: 'cleaning-pest',
      subcategoryName: 'Glass, Floor & Specialised Cleaning',
      bookingModel: 'quote',
      quantity: 1,
      demoPrice: undefined,
      priceLabel: 'Custom quotation',
      preferredDate: '2026-12-03',
      preferredSlot: '02:00 PM – 04:00 PM',
      location: { city: 'Bengaluru', locality: 'Indiranagar', pinCode: '560038' },
    },
  ];

  const totals = calculateCartTotals(sampleItems);
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.totalQuantity, 4);
  assert.equal(totals.demoSubtotal, 599 * 2 + 250 * 4);
  assert.equal(totals.pricedItemsCount, 2);
  assert.equal(totals.unpricedItemsCount, 1);
  assert.equal(totals.hasSubscriptionItems, true);

  assert.equal(resolveConfiguredUnitPrice(599, 'fixed', 'Standard Scope'), 599);
  assert.equal(resolveConfiguredUnitPrice(599, 'fixed', 'Intensive / Deep Scope'), 809);
  assert.equal(resolveConfiguredUnitPrice(599, 'fixed', 'Multi-Unit Bundle'), 1078);
  assert.equal(resolveConfiguredUnitPrice(169, 'subscription', undefined, '45–60 minutes'), 169);
  assert.equal(resolveConfiguredUnitPrice(169, 'subscription', undefined, '2 hours'), 296);
  assert.equal(resolveConfiguredUnitPrice(169, 'subscription', undefined, '3 hours'), 406);
  assert.equal(resolveConfiguredUnitPrice(169, 'subscription', undefined, '4 hours'), 507);
});

test('custom cleaning multi-step validation rejects empty required fields and accepts valid data', () => {
  const emptyForm: CustomCleaningFormData = {
    fullName: '',
    mobile: '123',
    email: 'invalid',
    city: '',
    locality: '',
    pinCode: '56',
    propertyAddress: '',
    propertyType: '',
    approxAreaSqFt: '',
    floors: '0',
    bedrooms: '',
    bathrooms: '0',
    balconies: '0',
    furnishingStatus: 'Furnished',
    occupancyStatus: 'Occupied',
    cleaningRequirements: [],
    customDescription: '',
    mediaFiles: [],
    preferredDate: '',
    preferredTime: '',
    urgency: 'Flexible',
  };

  const step1Errors = validateCustomCleaningStep(1, emptyForm);
  assert.ok(step1Errors.fullName);
  assert.ok(step1Errors.mobile);
  assert.ok(step1Errors.email);
  assert.ok(step1Errors.pinCode);

  const step2Errors = validateCustomCleaningStep(2, emptyForm);
  assert.ok(step2Errors.propertyType);
  assert.ok(step2Errors.approxAreaSqFt);

  const step3Errors = validateCustomCleaningStep(3, emptyForm);
  assert.ok(step3Errors.cleaningRequirements);

  const step5Errors = validateCustomCleaningStep(5, emptyForm);
  assert.ok(step5Errors.preferredDate);

  const validForm: CustomCleaningFormData = {
    ...emptyForm,
    fullName: 'Priya Sharma',
    mobile: '9876543210',
    email: 'priya@example.com',
    city: 'Bengaluru',
    locality: 'Whitefield',
    pinCode: '560066',
    propertyAddress: 'Villa 12, Palm Meadows',
    propertyType: 'Villa',
    approxAreaSqFt: '3400',
    floors: '2',
    bedrooms: '4',
    bathrooms: '4',
    balconies: '2',
    cleaningRequirements: ['Complete deep cleaning', 'Glass and window cleaning'],
    preferredDate: '2026-12-10',
    preferredTime: '10:00 AM – 12:00 PM',
  };

  assert.equal(Object.keys(validateCustomCleaningStep(1, validForm)).length, 0);
  assert.equal(Object.keys(validateCustomCleaningStep(2, validForm)).length, 0);
  assert.equal(Object.keys(validateCustomCleaningStep(3, validForm)).length, 0);
  assert.equal(Object.keys(validateCustomCleaningStep(5, validForm)).length, 0);
});

test('construction form, checkout form, media upload, and reference ID validations work', () => {
  const badConstruction: ConstructionQuoteFormData = {
    fullName: '',
    mobile: '',
    email: '',
    projectLocation: '',
    propertyType: '',
    projectType: '',
    approxAreaSqFt: '',
    currentCondition: '',
    workDescription: 'short',
    budgetRange: '',
    expectedStartDate: '',
    expectedTimeline: '',
    projectPhotos: [],
    designDocNames: [],
  };
  assert.ok(Object.keys(validateConstructionForm(badConstruction)).length >= 10);

  const badCheckout = validateCheckoutForm({
    customerName: 'A',
    mobile: '1234',
    email: 'nope',
    address: '12',
    locality: '',
    city: '',
    pinCode: '123',
  });
  assert.equal(Object.keys(badCheckout).length, 7);

  assert.equal(validateMediaUpload({ name: 'room.jpg', type: 'image/jpeg', size: 1024 * 500 }).valid, true);
  assert.equal(validateMediaUpload({ name: 'clip.mp4', type: 'video/mp4', size: 1024 * 1024 }).valid, true);
  assert.equal(validateMediaUpload({ name: 'huge.png', type: 'image/png', size: 15 * 1024 * 1024 }).valid, false);
  assert.equal(validateMediaUpload({ name: 'script.exe', type: 'application/octet-stream', size: 500 }).valid, false);

  const ref = generateReferenceId('CC');
  assert.match(ref, /^SL-CC-\d{4}-\d{4}$/);
});
