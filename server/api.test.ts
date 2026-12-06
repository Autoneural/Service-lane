import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'servicelane-test-'));

let server: http.Server;
let baseUrl = '';
let testMailOutbox: Array<{ to: string; subject: string; text: string }> = [];
let simulateCheckoutSignature: (orderId: string, paymentId: string) => string;
let hmacSha256Hex: (payload: string, secret: string) => string;
let riyacustomerToken = '';
let ayanCustomerToken = '';

function extractOtp(text: string): string {
  const m = text.match(/Verification code:\s*(\d{6})/);
  assert.ok(m, `Expected 6-digit OTP in email body: ${text}`);
  return m[1];
}

async function req(p: string, init: RequestInit = {}) {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  const res = await fetch(`${baseUrl}${p}`, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.DB_PATH = path.join(tempDir, 'test.db');
  process.env.DATABASE_URL = '';
  process.env.POSTGRES_URL = '';
  process.env.TURSO_DATABASE_URL = '';
  process.env.JWT_SECRET = 'stress-test-jwt-secret-key';
  process.env.ADMIN_EMAIL = 'owner@servicelane.in';
  process.env.ADMIN_PASSWORD = 'OwnerPass#2026';
  process.env.RAZORPAY_KEY_ID = '';
  process.env.RAZORPAY_KEY_SECRET = '';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'stress-webhook-secret';
  process.env.GOOGLE_SHEETS_WEBHOOK_URL = '';

  const [
    { attachUser },
    { ensureSchema },
    mailer,
    { seedIfEmpty },
    { loadSettings },
    { loadServiceOverrides },
    { publicRouter },
    { customerAuthRouter },
    { bookingsRouter },
    { quotesRouter },
    { paymentsRouter },
    { adminRouter },
    { seoRouter },
    razorpay,
    util,
  ] = await Promise.all([
    import('./auth'),
    import('./db'),
    import('./mailer'),
    import('./seed'),
    import('./settings'),
    import('./catalog'),
    import('./routes/public'),
    import('./routes/customerAuth'),
    import('./routes/bookings'),
    import('./routes/quotes'),
    import('./routes/payments'),
    import('./routes/admin'),
    import('./seo'),
    import('./razorpay'),
    import('./util'),
  ]);

  testMailOutbox = mailer.testMailOutbox;
  simulateCheckoutSignature = razorpay.simulateCheckoutSignature;
  hmacSha256Hex = util.hmacSha256Hex;

  await ensureSchema();
  await seedIfEmpty();
  await loadSettings();
  await loadServiceOverrides();

  const app = express();
  app.use(
    express.json({
      verify: (r, _res, buf) => {
        (r as Request).rawBody = buf.toString('utf8');
      },
    }),
  );
  app.use(attachUser);
  app.use('/api', publicRouter);
  app.use('/api/auth', customerAuthRouter);
  app.use('/api/bookings', bookingsRouter);
  app.use('/api/quotes', quotesRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/admin', adminRouter);
  app.use(seoRouter);
  const { handleDocumentRequest } = await import('./seo');
  const distIndex = path.join(process.cwd(), 'index.html');
  if (fs.existsSync(distIndex)) {
    app.get('*', (r, res) => {
      handleDocumentRequest(r, res, distIndex);
    });
  }
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof util.HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: err instanceof Error ? err.message : 'Server error' });
  });

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) await new Promise<void>((r) => server.close(() => r()));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('customer auth: signup OTP, password login, OTP lockout, reset password, and session isolation', async () => {
  testMailOutbox.length = 0;

  const otpReq = await req('/api/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email: 'customer1@example.com', purpose: 'signup' }),
  });
  assert.equal(otpReq.status, 200);
  assert.equal(testMailOutbox.length, 1);
  const signupCode = extractOtp(testMailOutbox[0].text);

  const tooSoon = await req('/api/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email: 'customer1@example.com', purpose: 'signup' }),
  });
  assert.equal(tooSoon.status, 400);

  const weakPw = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Riya Sen',
      mobile: '9876543210',
      email: 'customer1@example.com',
      password: 'short',
      otp: signupCode,
    }),
  });
  assert.equal(weakPw.status, 400);

  const signup = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Riya Sen',
      mobile: '9876543210',
      email: 'customer1@example.com',
      password: 'StrongPass#123',
      otp: signupCode,
    }),
  });
  assert.equal(signup.status, 201);
  assert.ok(signup.body.token);
  const customerToken = signup.body.token as string;
  riyacustomerToken = customerToken;

  const crossCheck = await req('/api/admin/dashboard', {
    headers: { authorization: `Bearer ${customerToken}` },
  });
  assert.equal(crossCheck.status, 401);

  const loginEmail = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'customer1@example.com', password: 'StrongPass#123' }),
  });
  assert.equal(loginEmail.status, 200);

  const loginMobile = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: '9876543210', password: 'StrongPass#123' }),
  });
  assert.equal(loginMobile.status, 200);

  const resetReq = await req('/api/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email: 'customer1@example.com', purpose: 'reset' }),
  });
  assert.equal(resetReq.status, 200);
  const resetCode = extractOtp(testMailOutbox[testMailOutbox.length - 1].text);

  for (let i = 0; i < 5; i += 1) {
    const badAttempt = await req('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'customer1@example.com', otp: '000000', newPassword: 'AnotherPass#123' }),
    });
    assert.equal(badAttempt.status, 401);
  }
  const lockedOut = await req('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'customer1@example.com', otp: resetCode, newPassword: 'AnotherPass#123' }),
  });
  assert.equal(lockedOut.status, 400);
});

test('booking auth requirement, detailed address validation, payment verification, webhook idempotency, and tracking', async () => {
  const unauthBooking = await req('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      customer: { name: 'Ayan Roy', mobile: '9123456789', email: 'ayan@example.com', city: 'Kolkata', locality: 'Salt Lake', pinCode: '700064', addressLine: 'Flat 4B, Sector 5' },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1 }],
    }),
  });
  assert.equal(unauthBooking.status, 401);

  testMailOutbox.length = 0;
  const ayanOtp = await req('/api/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email: 'ayan@example.com', purpose: 'signup' }),
  });
  assert.equal(ayanOtp.status, 200);
  const ayanSignup = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Ayan Roy',
      mobile: '9123456789',
      email: 'ayan@example.com',
      password: 'AyanStrong#2026',
      otp: extractOtp(testMailOutbox[0].text),
    }),
  });
  assert.equal(ayanSignup.status, 201);
  ayanCustomerToken = ayanSignup.body.token as string;
  const ayanHeader = { authorization: `Bearer ${ayanCustomerToken}` };

  const shortAddress = await req('/api/bookings', {
    method: 'POST',
    headers: ayanHeader,
    body: JSON.stringify({
      customer: { name: 'Ayan Roy', mobile: '9123456789', email: 'ayan@example.com', city: 'Kolkata', locality: 'Salt Lake', pinCode: '700064', addressLine: '12 Salt' },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1 }],
    }),
  });
  assert.equal(shortAddress.status, 400);

  const missingLocality = await req('/api/bookings', {
    method: 'POST',
    headers: ayanHeader,
    body: JSON.stringify({
      customer: { name: 'Ayan Roy', mobile: '9123456789', email: 'ayan@example.com', city: 'Kolkata', locality: '', pinCode: '700064', addressLine: 'Flat 4B, Tower 2, Urbana' },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1 }],
    }),
  });
  assert.equal(missingLocality.status, 400);

  const badPin = await req('/api/bookings', {
    method: 'POST',
    headers: ayanHeader,
    body: JSON.stringify({
      customer: { name: 'Ayan Roy', mobile: '9123456789', email: 'ayan@example.com', city: 'Kolkata', locality: 'Salt Lake', pinCode: '123', addressLine: 'Flat 4B, Tower 2, Urbana' },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1 }],
    }),
  });
  assert.equal(badPin.status, 400);

  const created = await req('/api/bookings', {
    method: 'POST',
    headers: ayanHeader,
    body: JSON.stringify({
      customer: {
        name: 'Ayan Roy',
        mobile: '9123456789',
        email: 'ayan@example.com',
        city: 'Kolkata',
        locality: 'Salt Lake',
        pinCode: '700064',
        addressLine: 'Flat 4B, Block CN, Sector 5',
        landmark: 'Wipro More',
      },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1, preferredDate: '2026-12-20', preferredSlot: '10:00 AM – 12:00 PM' }],
      paymentMethod: 'upi',
    }),
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.requiresPayment, true);
  assert.equal(created.body.order.amountPaise, 58882);

  const meAfterBooking = await req('/api/auth/me', { headers: ayanHeader });
  assert.equal(meAfterBooking.status, 200);
  assert.equal(meAfterBooking.body.addresses.length, 1);

  const intensivePkg = await req('/api/bookings', {
    method: 'POST',
    headers: ayanHeader,
    body: JSON.stringify({
      customer: {
        name: 'Ayan Roy',
        mobile: '9123456789',
        email: 'ayan@example.com',
        city: 'Kolkata',
        locality: 'Salt Lake',
        pinCode: '700064',
        addressLine: 'Flat 4B, Block CN, Sector 5',
      },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1, packageVariant: 'Intensive / Deep Scope' }],
      paymentMethod: 'cash_after_service',
    }),
  });
  assert.equal(intensivePkg.status, 201);
  assert.equal(intensivePkg.body.booking.subtotalPaise, 67400);
  assert.equal(intensivePkg.body.booking.totalPaise, 79532);

  const monthlyPlan = await req('/api/bookings', {
    method: 'POST',
    headers: ayanHeader,
    body: JSON.stringify({
      customer: {
        name: 'Ayan Roy',
        mobile: '9123456789',
        email: 'ayan@example.com',
        city: 'Kolkata',
        locality: 'Salt Lake',
        pinCode: '700064',
        addressLine: 'Flat 4B, Block CN, Sector 5',
      },
      items: [{ serviceSlug: 'instant-help-subscription-plans-monthly-housekeeping', quantity: 1 }],
      paymentMethod: 'cash_after_service',
    }),
  });
  assert.equal(monthlyPlan.status, 201);
  assert.equal(monthlyPlan.body.booking.subtotalPaise, 329900);

  const orderId = created.body.order.id as string;
  const paymentId = 'pay_stress_001';
  const sig = simulateCheckoutSignature(orderId, paymentId);

  const unauthVerify = await req('/api/payments/verify', {
    method: 'POST',
    body: JSON.stringify({ bookingId: created.body.booking.id, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: sig }),
  });
  assert.equal(unauthVerify.status, 401);

  const [v1, v2] = await Promise.all([
    req('/api/payments/verify', {
      method: 'POST',
      headers: ayanHeader,
      body: JSON.stringify({ bookingId: created.body.booking.id, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: sig }),
    }),
    req('/api/payments/verify', {
      method: 'POST',
      headers: ayanHeader,
      body: JSON.stringify({ bookingId: created.body.booking.id, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: sig }),
    }),
  ]);
  assert.equal(v1.status, 200);
  assert.equal(v2.status, 200);
  assert.equal(v1.body.verified, true);
  assert.equal(v2.body.verified, true);

  const webhookPayload = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: paymentId, order_id: orderId, amount: 58882, method: 'upi' } } },
  });
  const badWebhook = await req('/api/payments/webhook', {
    method: 'POST',
    headers: { 'x-razorpay-signature': 'tampered' },
    body: webhookPayload,
  });
  assert.equal(badWebhook.status, 401);

  const validWebhookSig = hmacSha256Hex(webhookPayload, 'stress-webhook-secret');
  const goodWebhook = await req('/api/payments/webhook', {
    method: 'POST',
    headers: { 'x-razorpay-signature': validWebhookSig },
    body: webhookPayload,
  });
  assert.equal(goodWebhook.status, 200);

  const wrongTrack = await req(`/api/bookings/track?reference=${created.body.booking.referenceNumber}&mobile=9999999999`);
  assert.equal(wrongTrack.status, 404);

  const rightTrack = await req(`/api/bookings/track?reference=${created.body.booking.referenceNumber}&mobile=9123456789`);
  assert.equal(rightTrack.status, 200);
  assert.equal(rightTrack.body.booking.paymentStatus, 'paid');

  const cancelPaid = await req(`/api/bookings/${created.body.booking.referenceNumber}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ mobile: '9123456789' }),
  });
  assert.equal(cancelPaid.status, 400);
});

test('admin login, staff password reset, invalid date filter, and blank email preservation', async () => {
  const adminLogin = await req('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@servicelane.in', password: 'OwnerPass#2026' }),
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.token as string;

  const adminAsCustomer = await req('/api/auth/me', {
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminAsCustomer.status, 401);

  const badDate = await req('/api/admin/orders?from=not-a-date', {
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(badDate.status, 400);

  const searchCust = await req('/api/admin/customers?q=riya', {
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(searchCust.status, 200);
  assert.equal(searchCust.body.customers.length, 1);
  assert.equal(searchCust.body.customers[0].email, 'customer1@example.com');

  const repeatBooking = await req('/api/bookings', {
    method: 'POST',
    headers: { authorization: `Bearer ${riyacustomerToken}` },
    body: JSON.stringify({
      customer: { name: 'Riya Sen', mobile: '9876543210', email: '', city: 'Kolkata', locality: 'Salt Lake', pinCode: '700064', addressLine: '14A Sector 1, Salt Lake' },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1 }],
      paymentMethod: 'cash_after_service',
    }),
  });
  assert.equal(repeatBooking.status, 201);
  assert.equal(repeatBooking.body.booking.email, 'customer1@example.com');

  const staffResetReq = await req('/api/admin/auth/request-reset', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@servicelane.in' }),
  });
  assert.equal(staffResetReq.status, 200);
  const staffCode = extractOtp(testMailOutbox[testMailOutbox.length - 1].text);

  const staffReset = await req('/api/admin/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@servicelane.in', otp: staffCode, newPassword: 'OwnerNewPass#2026' }),
  });
  assert.equal(staffReset.status, 200);

  const relogin = await req('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@servicelane.in', password: 'OwnerNewPass#2026' }),
  });
  assert.equal(relogin.status, 200);
});

test('quotes, quote tracking, payment failures, refunds, CRM notesCount, and RBAC enforcement', async () => {
  const badQuote = await req('/api/quotes/custom-cleaning', {
    method: 'POST',
    body: JSON.stringify({ data: { fullName: '', mobile: '123', city: '' } }),
  });
  assert.equal(badQuote.status, 400);

  const cleaningQuote = await req('/api/quotes/custom-cleaning', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        fullName: 'Priya Sharma',
        mobile: '9876501234',
        email: 'priya@example.com',
        city: 'Kolkata',
        locality: 'New Town',
        pinCode: '700156',
        propertyAddress: 'Block C, Action Area 1',
        propertyType: 'Villa',
        approxAreaSqFt: '3200',
        floors: '2',
        bedrooms: '4',
        bathrooms: '4',
        balconies: '2',
        furnishingStatus: 'Furnished',
        occupancyStatus: 'Occupied',
        cleaningRequirements: ['Complete deep cleaning', 'Glass and window cleaning'],
        customDescription: 'Deep cleaning before housewarming',
        mediaFiles: ['living-room.jpg'],
        preferredDate: '2026-12-22',
        preferredTime: '10:00 AM – 12:00 PM',
        urgency: 'Flexible',
      },
    }),
  });
  assert.equal(cleaningQuote.status, 201);
  assert.ok(cleaningQuote.body.lead.referenceNumber);

  const constructionQuote = await req('/api/quotes/construction', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        fullName: 'Arjun Bose',
        mobile: '9876505678',
        email: 'arjun@example.com',
        projectLocation: 'Ballygunge, Kolkata',
        propertyType: 'Residential',
        projectType: 'Interior renovation',
        approxAreaSqFt: '1800',
        currentCondition: 'Occupied home',
        workDescription: 'Complete modular kitchen, false ceiling, and wall waterproofing.',
        budgetRange: '₹5L – ₹10L',
        expectedStartDate: '2027-01-10',
        expectedTimeline: '6–8 weeks',
        projectPhotos: [],
        designDocNames: [],
      },
    }),
  });
  assert.equal(constructionQuote.status, 201);

  const contact = await req('/api/quotes/contact', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Neha Das',
      mobile: '9876509999',
      email: 'neha@example.com',
      subject: 'Society AMC enquiry',
      message: 'Need annual maintenance contract quote for 30 apartments in Salt Lake.',
    }),
  });
  assert.equal(contact.status, 201);

  const callback = await req('/api/quotes/callback', {
    method: 'POST',
    body: JSON.stringify({ name: 'Rohan Sen', mobile: '9876504321', city: 'Kolkata' }),
  });
  assert.equal(callback.status, 201);

  const wrongTrack = await req(
    `/api/quotes/track?reference=${cleaningQuote.body.lead.referenceNumber}&mobile=9000000000`,
  );
  assert.equal(wrongTrack.status, 404);

  const rightTrack = await req(
    `/api/quotes/track?reference=${cleaningQuote.body.lead.referenceNumber}&mobile=9876501234`,
  );
  assert.equal(rightTrack.status, 200);
  assert.equal(rightTrack.body.lead.referenceNumber, cleaningQuote.body.lead.referenceNumber);

  const bookingForFail = await req('/api/bookings', {
    method: 'POST',
    headers: { authorization: `Bearer ${ayanCustomerToken}` },
    body: JSON.stringify({
      customer: { name: 'Ayan Roy', mobile: '9123456789', email: 'ayan@example.com', city: 'Kolkata', locality: 'Salt Lake', pinCode: '700064', addressLine: 'Flat 4B, Block CN, Sector 5' },
      items: [{ serviceSlug: 'appliance-repair-air-conditioner-foam-jet-ac-servicing', quantity: 1 }],
      paymentMethod: 'card',
    }),
  });
  assert.equal(bookingForFail.status, 201);
  const otherFailResp = await req('/api/payments/failed', {
    method: 'POST',
    headers: { authorization: `Bearer ${riyacustomerToken}` },
    body: JSON.stringify({ razorpay_order_id: bookingForFail.body.order.id, reason: 'Cross-customer tampering' }),
  });
  assert.equal(otherFailResp.status, 403);

  const failedResp = await req('/api/payments/failed', {
    method: 'POST',
    headers: { authorization: `Bearer ${ayanCustomerToken}` },
    body: JSON.stringify({ razorpay_order_id: bookingForFail.body.order.id, reason: 'Bank declined' }),
  });
  assert.equal(failedResp.status, 200);

  const retryPayment = await req(`/api/bookings/${bookingForFail.body.booking.referenceNumber}/retry-payment`, {
    method: 'POST',
    headers: { authorization: `Bearer ${ayanCustomerToken}` },
    body: JSON.stringify({ paymentMethod: 'upi' }),
  });
  assert.equal(retryPayment.status, 200);
  assert.equal(retryPayment.body.requiresPayment, true);
  assert.notEqual(retryPayment.body.order.id, bookingForFail.body.order.id);

  const ownerLogin = await req('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@servicelane.in', password: 'OwnerNewPass#2026' }),
  });
  assert.equal(ownerLogin.status, 200);
  const ownerToken = ownerLogin.body.token as string;
  const authHeader = { authorization: `Bearer ${ownerToken}` };

  const paymentsList = await req('/api/admin/payments?q=pay_stress_001', { headers: authHeader });
  assert.equal(paymentsList.status, 200);
  assert.equal(paymentsList.body.payments.length, 1);
  const paidRow = paymentsList.body.payments[0];
  assert.equal(paidRow.status, 'captured');

  const overRefund = await req(`/api/admin/payments/${paidRow.id}/refund`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ amountPaise: 9999999, reason: 'Too large' }),
  });
  assert.equal(overRefund.status, 400);

  const partialRefund = await req(`/api/admin/payments/${paidRow.id}/refund`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ amountPaise: 10000, reason: 'Customer goodwill' }),
  });
  assert.equal(partialRefund.status, 200);
  assert.equal(partialRefund.body.payment.status, 'partially_refunded');

  const leadsSearch = await req('/api/admin/leads?q=priya', { headers: authHeader });
  assert.equal(leadsSearch.status, 200);
  assert.equal(leadsSearch.body.leads.length, 1);
  const priyaLead = leadsSearch.body.leads[0];
  assert.equal(priyaLead.notesCount, 0);

  const addLeadNote = await req(`/api/admin/leads/${priyaLead.id}/notes`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ body: 'Confirmed site visit for Saturday morning.' }),
  });
  assert.equal(addLeadNote.status, 200);

  const leadsAfterNote = await req('/api/admin/leads?q=priya', { headers: authHeader });
  assert.equal(leadsAfterNote.status, 200);
  assert.equal(leadsAfterNote.body.leads[0].notesCount, 1);

  const custSearch = await req('/api/admin/customers?q=priya', { headers: authHeader });
  assert.equal(custSearch.status, 200);
  const priyaCustomerId = custSearch.body.customers[0].id as string;

  const custDetail = await req(`/api/admin/customers/${priyaCustomerId}`, { headers: authHeader });
  assert.equal(custDetail.status, 200);
  assert.equal(custDetail.body.leads.length, 1);

  const addCustNote = await req(`/api/admin/customers/${priyaCustomerId}/notes`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ body: 'Prefers WhatsApp updates before arrival.' }),
  });
  assert.equal(addCustNote.status, 200);

  const createSupport = await req('/api/admin/auth/users', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      name: 'Support Rep',
      email: 'support@servicelane.in',
      password: 'SupportPass#2026',
      role: 'support',
    }),
  });
  assert.equal(createSupport.status, 200);

  const supportLogin = await req('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'support@servicelane.in', password: 'SupportPass#2026' }),
  });
  assert.equal(supportLogin.status, 200);
  const supportHeader = { authorization: `Bearer ${supportLogin.body.token}` };

  const supportUsersBlocked = await req('/api/admin/auth/users', { headers: supportHeader });
  assert.equal(supportUsersBlocked.status, 403);

  const supportSettingsBlocked = await req('/api/admin/settings', {
    method: 'PATCH',
    headers: supportHeader,
    body: JSON.stringify({ company_name: 'Hacked' }),
  });
  assert.equal(supportSettingsBlocked.status, 403);
});

test('SEO, AEO, and GEO crawler endpoints return robots.txt, dynamic sitemap.xml, and llms.txt', async () => {
  const robots = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(robots.status, 200);
  const robotsText = await robots.text();
  assert.match(robotsText, /Sitemap: .*\/sitemap\.xml/);
  assert.match(robotsText, /Content-Signal: search=yes, ai-input=yes, ai-train=no/);
  assert.match(robotsText, /PerplexityBot/);

  const mcpCard = await fetch(`${baseUrl}/.well-known/mcp/server-card.json`);
  assert.equal(mcpCard.status, 200);
  assert.match(mcpCard.headers.get('content-type') ?? '', /application\/json/);
  const mcpJson = (await mcpCard.json()) as { name: string; endpoint: string; capabilities: { tools?: unknown } };
  assert.equal(mcpJson.name, 'servicelane-home-services');
  assert.ok(mcpJson.endpoint.endsWith('/mcp'));
  assert.ok(mcpJson.capabilities.tools);

  const mcpInit = await req('/mcp', {
    method: 'POST',
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
  });
  assert.equal(mcpInit.status, 200);

  const mcpSearch = await req('/mcp', {
    method: 'POST',
    body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'search_services', arguments: { query: 'Foam-jet AC' } } }),
  });
  assert.equal(mcpSearch.status, 200);

  const sitemap = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get('content-type') ?? '', /xml/);
  const xml = await sitemap.text();
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(xml, /\/services\/appliance-repair<\/loc>/);
  assert.match(xml, /\/service\/appliance-repair-air-conditioner-foam-jet-ac-servicing<\/loc>/);
  assert.match(xml, /\/service\/instant-help-subscription-plans-monthly-housekeeping<\/loc>/);

  const llms = await fetch(`${baseUrl}/llms.txt`);
  assert.equal(llms.status, 200);
  const llmsText = await llms.text();
  assert.match(llmsText, /# ServiceLane/);
  assert.match(llmsText, /info@servicelane\.in/);

  const llmsFull = await fetch(`${baseUrl}/llms-full.txt`);
  assert.equal(llmsFull.status, 200);
  const fullText = await llmsFull.text();
  assert.match(fullText, /Foam-jet AC servicing/);

  const homeHtml = await fetch(`${baseUrl}/`, { headers: { accept: 'text/html' } });
  assert.equal(homeHtml.status, 200);
  assert.match(homeHtml.headers.get('link') ?? '', /rel="alternate"/);
  const rawHtml = await homeHtml.text();
  assert.match(rawHtml, /<h1>Your Home Deserves Professional Care\.<\/h1>/);
  assert.match(rawHtml, /href="\/terms"/);
  assert.match(rawHtml, /href="\/privacy"/);
  assert.match(rawHtml, /href="\/refund-policy"/);
  assert.match(rawHtml, /mailto:info@servicelane\.in/);
  assert.match(rawHtml, /"PostalAddress"/);
  assert.match(rawHtml, /"FAQPage"/);

  const termsRes = await fetch(`${baseUrl}/terms`);
  assert.equal(termsRes.status, 200);

  const homeMd = await fetch(`${baseUrl}/`, { headers: { accept: 'text/markdown' } });
  assert.equal(homeMd.status, 200);
  assert.match(homeMd.headers.get('content-type') ?? '', /text\/markdown/);
  const mdText = await homeMd.text();
  assert.match(mdText, /# ServiceLane/);

  const missing = await fetch(`${baseUrl}/this-page-definitely-does-not-exist`);
  assert.equal(missing.status, 404);
});
