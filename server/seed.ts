import { ALL_SERVICES } from '../src/data/catalog';
import { get, run } from './db';
import { hashPassword } from './auth';
import { newId, nowIso, toPaise } from './util';
import { logActivity } from './activity';

/**
 * First-run seed: staff accounts plus a realistic order book, enquiry
 * pipeline and task list so the admin panel opens with data in it.
 * Safe to run repeatedly — it only seeds when the users table is empty.
 */

const STAFF = [
  { email: 'admin@servicelane.in', name: 'Rahul Menon', password: 'Admin@1234', role: 'owner' },
  { email: 'priya@servicelane.in', name: 'Priya Nair', password: 'Manager@1234', role: 'manager' },
  { email: 'arjun@servicelane.in', name: 'Arjun Reddy', password: 'Support@1234', role: 'support' },
];

const CUSTOMERS = [
  { name: 'Rohit Sharma', mobile: '9845012345', email: 'rohit.sharma@gmail.com', city: 'Bengaluru', locality: 'Indiranagar', pin: '560038', address: 'Flat 402, Palm Grove Residency, 12th Main Road' },
  { name: 'Ananya Iyer', mobile: '9821145678', email: 'ananya.iyer@gmail.com', city: 'Bengaluru', locality: 'Koramangala', pin: '560034', address: '7th Block, 80 Feet Road' },
  { name: 'Vikram Desai', mobile: '9930178901', email: 'vikram.desai@gmail.com', city: 'Mumbai', locality: 'Powai', pin: '400076', address: 'Lake View Apartments, Hiranandani Gardens' },
  { name: 'Sneha Kulkarni', mobile: '9765023456', email: 'sneha.kulkarni@gmail.com', city: 'Pune', locality: 'Baner', pin: '411045', address: 'Flat 12B, Sunrise Residency' },
  { name: 'Karthik Subramanian', mobile: '9840067890', email: 'karthik.s@gmail.com', city: 'Chennai', locality: 'Adyar', pin: '600020', address: '14, 3rd Avenue, Besant Nagar' },
  { name: 'Meera Krishnan', mobile: '9876011223', email: 'meera.krishnan@gmail.com', city: 'Bengaluru', locality: 'Whitefield', pin: '560066', address: 'Villa 14, Greenwood Enclave, Varthur Road' },
  { name: 'Aditya Bhatt', mobile: '9910045678', email: 'aditya.bhatt@gmail.com', city: 'Delhi NCR', locality: 'Gurugram DLF Phase 4', pin: '122009', address: 'Tower C, DLF Cyber City' },
  { name: 'Nisha Verma', mobile: '9867033445', email: 'nisha.verma@gmail.com', city: 'Hyderabad', locality: 'Gachibowli', pin: '500032', address: 'Flat 902, My Home Avatar' },
  { name: 'Farhan Qureshi', mobile: '9830055667', email: 'farhan.q@gmail.com', city: 'Mumbai', locality: 'Bandra West', pin: '400050', address: '402, Sea Breeze CHS, Carter Road' },
  { name: 'Divya Rao', mobile: '9880022334', email: 'divya.rao@gmail.com', city: 'Bengaluru', locality: 'HSR Layout', pin: '560102', address: 'Sector 2, 27th Main Road' },
];

const SERVICE_INDEX = new Map(ALL_SERVICES.map((service) => [service.slug, service]));

function item(slug: string, opts: { qty?: number; date?: string; slot?: string } = {}) {
  const service = SERVICE_INDEX.get(slug);
  if (!service) throw new Error(`Unknown seed service: ${slug}`);
  return {
    cartItemId: newId('ci'),
    serviceId: service.id,
    serviceSlug: service.slug,
    serviceName: service.name,
    categorySlug: service.categorySlug,
    subcategoryName: service.subcategoryName,
    bookingModel: service.bookingModel,
    quantity: opts.qty ?? 1,
    demoPrice: service.demoPrice,
    priceLabel: service.demoPrice ? `₹${service.demoPrice}` : 'Custom quotation after assessment',
    preferredDate: opts.date ?? '',
    preferredSlot: opts.slot ?? '10:00 AM – 12:00 PM',
    location: { city: '', locality: '', pinCode: '', addressLine: '', label: 'Home' },
  };
}

function daysAgoIso(days: number, hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, (days * 7) % 60, 0, 0);
  return d.toISOString();
}

interface SeedBooking {
  customer: number;
  items: ReturnType<typeof item>[];
  status: string;
  paymentStatus: string;
  method: string;
  daysAgo: number;
  notes?: string;
}

const BOOKINGS: SeedBooking[] = [
  { customer: 0, items: [item('appliance-repair-air-conditioner-foam-jet-ac-servicing')], status: 'completed', paymentStatus: 'paid', method: 'upi', daysAgo: 26 },
  { customer: 1, items: [item('appliance-repair-washing-machine-top-load-washing-machine-check-up'), item('appliance-repair-refrigerator-cooling-failure-diagnosis')], status: 'completed', paymentStatus: 'paid', method: 'card', daysAgo: 24 },
  { customer: 2, items: [item('appliance-repair-air-conditioner-split-ac-installation-and-uninstallation', { qty: 2 })], status: 'confirmed', paymentStatus: 'paid', method: 'upi', daysAgo: 21 },
  { customer: 3, items: [item('appliance-repair-water-purifier-ro-complete-filter-replacement')], status: 'completed', paymentStatus: 'paid', method: 'upi', daysAgo: 19 },
  { customer: 4, items: [item('appliance-repair-cooler-air-purifier-air-cooler-servicing')], status: 'cancelled', paymentStatus: 'refunded', method: 'upi', daysAgo: 18, notes: 'Customer rescheduled to next month; refund issued.' },
  { customer: 5, items: [item('appliance-repair-air-conditioner-water-leakage-resolution')], status: 'completed', paymentStatus: 'paid', method: 'card', daysAgo: 16 },
  { customer: 6, items: [item('appliance-repair-air-conditioner-ac-filter-cleaning', { qty: 3 })], status: 'in_progress', paymentStatus: 'paid', method: 'upi', daysAgo: 14 },
  { customer: 7, items: [item('appliance-repair-refrigerator-single-door-refrigerator-repair')], status: 'confirmed', paymentStatus: 'pending', method: 'upi', daysAgo: 12 },
  { customer: 8, items: [item('appliance-repair-air-conditioner-ac-pcb-repair')], status: 'pending_review', paymentStatus: 'unpaid', method: 'upi', daysAgo: 11, notes: 'Diagnosis pending — parts availability to be confirmed with service centre.' },
  { customer: 9, items: [item('appliance-repair-washing-machine-front-load-washing-machine-check-up')], status: 'completed', paymentStatus: 'paid', method: 'upi', daysAgo: 10 },
  { customer: 0, items: [item('appliance-repair-air-conditioner-low-cooling-inspection'), item('appliance-repair-air-conditioner-nitrogen-leak-testing')], status: 'confirmed', paymentStatus: 'paid', method: 'upi', daysAgo: 9 },
  { customer: 1, items: [item('appliance-repair-refrigerator-double-door-refrigerator-repair')], status: 'request_submitted', paymentStatus: 'pending', method: 'card', daysAgo: 8 },
  { customer: 5, items: [item('appliance-repair-air-conditioner-split-ac-servicing', { qty: 4 })], status: 'in_progress', paymentStatus: 'paid', method: 'upi', daysAgo: 7 },
  { customer: 3, items: [item('appliance-repair-water-purifier-ro-ro-repair-check-up')], status: 'completed', paymentStatus: 'paid', method: 'cash_after_service', daysAgo: 6 },
  { customer: 6, items: [item('appliance-repair-cooler-air-purifier-cooler-pump-and-motor-repair')], status: 'request_submitted', paymentStatus: 'unpaid', method: 'cash_after_service', daysAgo: 5 },
  { customer: 2, items: [item('appliance-repair-air-conditioner-brazing-and-gas-refill', { qty: 2 })], status: 'confirmed', paymentStatus: 'paid', method: 'card', daysAgo: 4 },
  { customer: 4, items: [item('appliance-repair-refrigerator-thermostat-repair')], status: 'pending_review', paymentStatus: 'unpaid', method: 'upi', daysAgo: 3, notes: 'Quote to be prepared after site visit.' },
  { customer: 7, items: [item('appliance-repair-air-conditioner-post-service-pressure-checking')], status: 'confirmed', paymentStatus: 'paid', method: 'upi', daysAgo: 3 },
  { customer: 8, items: [item('appliance-repair-washing-machine-drum-repair')], status: 'request_submitted', paymentStatus: 'pending', method: 'upi', daysAgo: 2 },
  { customer: 9, items: [item('appliance-repair-air-conditioner-window-ac-installation-and-uninstallation')], status: 'confirmed', paymentStatus: 'paid', method: 'upi', daysAgo: 2 },
  { customer: 0, items: [item('appliance-repair-refrigerator-door-seal-repair')], status: 'request_submitted', paymentStatus: 'pending', method: 'upi', daysAgo: 1 },
  { customer: 1, items: [item('appliance-repair-air-conditioner-ac-noise-troubleshooting')], status: 'confirmed', paymentStatus: 'paid', method: 'upi', daysAgo: 1 },
  { customer: 5, items: [item('appliance-repair-air-conditioner-power-jet-ac-servicing', { qty: 2 })], status: 'request_submitted', paymentStatus: 'pending', method: 'upi', daysAgo: 0 },
  { customer: 6, items: [item('appliance-repair-cooler-air-purifier-air-purifier-filter-servicing')], status: 'request_submitted', paymentStatus: 'pending', method: 'card', daysAgo: 0 },
];

interface SeedLead {
  type: string;
  stage: string;
  customer: number;
  daysAgo: number;
  valueRupees?: number;
  formData: Record<string, unknown>;
  assignee?: number;
  lostReason?: string;
}

const LEADS: SeedLead[] = [
  { type: 'custom_cleaning', stage: 'won', customer: 5, daysAgo: 22, valueRupees: 28000, assignee: 2, formData: { propertyType: 'Villa', approxAreaSqFt: '3200', floors: '2', bedrooms: '4', bathrooms: '4', furnishingStatus: 'Furnished', occupancyStatus: 'Occupied', urgency: 'Within 7 days', customDescription: 'Full villa deep cleaning before a family event.', preferredDate: '2026-12-08' } },
  { type: 'construction_quote', stage: 'quoted', customer: 2, daysAgo: 17, valueRupees: 850000, assignee: 1, formData: { projectType: 'Kitchen Renovation', propertyType: 'Independent house', approxAreaSqFt: '240', budgetRange: '₹5 Lakhs – ₹15 Lakhs', expectedTimeline: '4–6 Weeks', currentCondition: 'Occupied — needs phased remodel', workDescription: 'Replace granite counter, redo concealed plumbing, retile backsplash.' } },
  { type: 'custom_cleaning', stage: 'contacted', customer: 9, daysAgo: 12, valueRupees: 12500, assignee: 3, formData: { propertyType: '3 BHK Apartment', approxAreaSqFt: '1650', floors: '1', bedrooms: '3', bathrooms: '3', furnishingStatus: 'Semi-Furnished', occupancyStatus: 'Occupied', urgency: 'Flexible', customDescription: 'Move-out cleaning, includes balcony and utility area.' } },
  { type: 'contact', stage: 'new', customer: 3, daysAgo: 9, formData: { subject: 'Corporate AMC for 12 apartments', message: 'We manage a society in Baner and want an annual maintenance contract for AC and water purifiers.' } },
  { type: 'construction_quote', stage: 'contacted', customer: 6, daysAgo: 8, valueRupees: 1500000, assignee: 1, formData: { projectType: 'Full home renovation', propertyType: 'Builder floor', approxAreaSqFt: '1800', budgetRange: '₹15 Lakhs – ₹30 Lakhs', expectedTimeline: '3–4 Months', currentCondition: 'Tenanted — phased handover', workDescription: 'Complete renovation across 3 floors including false ceiling and electrical rewiring.' } },
  { type: 'callback', stage: 'new', customer: 4, daysAgo: 6, formData: { interest: 'Annual AC service plan', preferredTime: 'Evening after 6 PM' } },
  { type: 'custom_cleaning', stage: 'quoted', customer: 7, daysAgo: 5, valueRupees: 6400, assignee: 2, formData: { propertyType: '2 BHK Apartment', approxAreaSqFt: '980', floors: '1', bedrooms: '2', bathrooms: '2', furnishingStatus: 'Furnished', occupancyStatus: 'Vacant', urgency: 'Within 7 days', customDescription: 'Handover cleaning for a rental property in Gachibowli.' } },
  { type: 'contact', stage: 'new', customer: 8, daysAgo: 4, formData: { subject: 'Wedding week deep cleaning', message: 'Need deep cleaning for a 4BHK in Bandra West on 18th December, 3 bathrooms and kitchen.' } },
  { type: 'callback', stage: 'contacted', customer: 0, daysAgo: 3, assignee: 3, formData: { interest: 'Painting consultation for 3BHK', preferredTime: 'Weekend morning' } },
  { type: 'construction_quote', stage: 'new', customer: 1, daysAgo: 2, valueRupees: 450000, formData: { projectType: 'Bathroom renovation', propertyType: 'Apartment', approxAreaSqFt: '120', budgetRange: '₹2 Lakhs – ₹5 Lakhs', expectedTimeline: '4–6 Weeks', currentCondition: 'Needs full strip-out', workDescription: 'Retile two bathrooms, replace CPVC lines and sanitary ware.' } },
  { type: 'custom_cleaning', stage: 'lost', customer: 2, daysAgo: 15, assignee: 2, lostReason: 'Competitor quoted 20% lower', formData: { propertyType: '4 BHK Apartment', approxAreaSqFt: '2400', urgency: 'Urgent', customDescription: 'Post-renovation cleaning with debris removal.' } },
  { type: 'contact', stage: 'new', customer: 5, daysAgo: 1, formData: { subject: 'Refer a friend', message: 'Is there a referral discount for AC servicing?' } },
];

const TASKS = [
  { title: 'Call back Aditya Bhatt about society AMC pricing', entity: 'lead', daysAgo: 2, due: 1, priority: 'high', assignee: 2 },
  { title: 'Prepare quotation for DLF Cyber City renovation', entity: 'lead', daysAgo: 6, due: 2, priority: 'urgent', assignee: 1 },
  { title: 'Confirm parts availability for AC PCB repair order', entity: 'booking', daysAgo: 9, due: 0, priority: 'normal', assignee: 3 },
  { title: 'Follow up with Sneha Kulkarni on move-out cleaning quote', entity: 'lead', daysAgo: 10, due: 3, priority: 'normal', assignee: 3 },
  { title: 'Verify refund receipt for cancelled air cooler order', entity: 'booking', daysAgo: 17, due: -1, priority: 'high', assignee: 2 },
  { title: 'Update painting consultation slot for Rohit Sharma', entity: 'lead', daysAgo: 2, due: 4, priority: 'low', assignee: 3 },
  { title: 'Assign technician for HSR air purifier servicing', entity: 'booking', daysAgo: 0, due: 1, priority: 'normal', assignee: 3 },
  { title: 'Send annual plan proposal to Meera Krishnan', entity: 'lead', daysAgo: 4, due: 5, priority: 'normal', assignee: 2 },
];

const NOTES = [
  { entity: 'lead', index: 1, body: 'Client is a facilities manager; wants GST invoice and a single point of contact. Sent the AMC one-pager.', author: 'Priya Nair' },
  { entity: 'lead', index: 4, body: 'Site visit scheduled with the civil supervisor. Budget may stretch to 18L if waterproofing is included.', author: 'Rahul Menon' },
  { entity: 'lead', index: 10, body: 'Lost on price. Customer may return for the next property — keep in the pipeline for January.', author: 'Priya Nair' },
  { entity: 'booking', index: 8, body: 'PCB board out of stock at the service centre; ETA 3 days. Customer informed by SMS.', author: 'Arjun Reddy' },
  { entity: 'booking', index: 16, body: 'Thermostat quote to be prepared after the site visit on Friday.', author: 'Priya Nair' },
];

export async function seedIfEmpty(options: { force?: boolean } = {}): Promise<boolean> {
  const userCount = Number((await get<{ n: number }>('SELECT COUNT(*) AS n FROM users'))?.n ?? 0);
  if (userCount > 0 && !options.force) return false;

  const createdUserIds: Record<string, string> = {};
  for (const staff of STAFF) {
    const existing = await get<{ id: string }>('SELECT id FROM users WHERE email = ?', [staff.email]);
    if (existing) {
      createdUserIds[staff.email] = existing.id;
      continue;
    }
    const id = newId('usr');
    await run('INSERT INTO users (id, email, name, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)', [
      id,
      staff.email,
      staff.name,
      await hashPassword(staff.password),
      staff.role,
      nowIso(),
    ]);
    createdUserIds[staff.email] = id;
  }

  const existingBookings = Number((await get<{ n: number }>('SELECT COUNT(*) AS n FROM bookings'))?.n ?? 0);
  if (existingBookings > 0) return true;

  const customerIds: string[] = [];
  for (const customer of CUSTOMERS) {
    const id = newId('cus');
    const created = daysAgoIso(30, 10);
    await run('INSERT INTO customers (id, name, email, mobile, city, locality, pin_code, address_line, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      id,
      customer.name,
      customer.email,
      customer.mobile,
      customer.city,
      customer.locality,
      customer.pin,
      customer.address,
      created,
      created,
    ]);
    customerIds.push(id);
  }

  const bookingIds: string[] = [];
  for (const [index, seed] of BOOKINGS.entries()) {
    const id = newId('bkg');
    const createdAt = daysAgoIso(seed.daysAgo, 9 + (index % 9));
    const subtotal = seed.items.reduce((sum, entry) => sum + (entry.demoPrice ? toPaise(entry.demoPrice) * entry.quantity : 0), 0);
    const tax = Math.round(subtotal * 0.18);
    const customer = CUSTOMERS[seed.customer];
    const reference = `SL-BK-${createdAt.slice(2, 4)}${createdAt.slice(5, 7)}-${String(1000 + index * 137).slice(0, 4)}`;
    const hasUnpriced = seed.items.some((entry) => entry.demoPrice === undefined);

    const items = seed.items.map((entry) => ({
      ...entry,
      location: { city: customer.city, locality: customer.locality, pinCode: customer.pin, addressLine: customer.address, label: 'Home' },
    }));

    await run(
      `INSERT INTO bookings (id, reference_number, customer_id, status, payment_status, payment_method, items_json,
        subtotal, tax, discount, total, has_unpriced_items, address_json, notes, source, created_at, updated_at, confirmed_at, completed_at, cancelled_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'web', ?, ?, ?, ?, ?)`,
      [
        id,
        reference,
        customerIds[seed.customer],
        seed.status,
        seed.paymentStatus,
        seed.method,
        JSON.stringify(items),
        subtotal,
        tax,
        subtotal + tax,
        hasUnpriced ? 1 : 0,
        JSON.stringify({ city: customer.city, locality: customer.locality, pinCode: customer.pin, addressLine: customer.address, label: 'Home' }),
        seed.notes ?? null,
        createdAt,
        createdAt,
        ['confirmed', 'in_progress', 'completed'].includes(seed.status) ? createdAt : null,
        seed.status === 'completed' ? createdAt : null,
        seed.status === 'cancelled' ? createdAt : null,
      ],
    );
    bookingIds.push(id);

    if (seed.paymentStatus === 'paid' || seed.paymentStatus === 'refunded') {
      const paymentId = `pay_demo_${String(index + 1).padStart(4, '0')}`;
      await run(
        `INSERT INTO payments (id, booking_id, razorpay_order_id, razorpay_payment_id, amount, currency, method, status, simulated, signature_verified, refund_amount, refunded_at, events_json, created_at, captured_at)
         VALUES (?, ?, ?, ?, ?, 'INR', ?, ?, 1, 1, ?, ?, ?, ?, ?)`,
        [
          paymentId,
          id,
          `order_demo_${String(index + 1).padStart(4, '0')}`,
          `pay_demo_${String(index + 1).padStart(4, '0')}`,
          subtotal + tax,
          seed.method === 'card' ? 'card' : 'upi',
          seed.paymentStatus === 'refunded' ? 'refunded' : 'captured',
          seed.paymentStatus === 'refunded' ? subtotal + tax : 0,
          seed.paymentStatus === 'refunded' ? createdAt : null,
          JSON.stringify([{ type: 'payment.captured:checkout', at: createdAt }]),
          createdAt,
          createdAt,
        ],
      );
      await run("UPDATE bookings SET razorpay_order_id = ? WHERE id = ?", [`order_demo_${String(index + 1).padStart(4, '0')}`, id]);
    }
  }

  const leadIds: string[] = [];
  for (const [index, seed] of LEADS.entries()) {
    const id = newId('lead');
    const createdAt = daysAgoIso(seed.daysAgo, 11 + (index % 7));
    const reference = `SL-LD-${createdAt.slice(2, 4)}${createdAt.slice(5, 7)}-${String(2000 + index * 91).slice(0, 4)}`;
    const assignee = seed.assignee ? [createdUserIds['priya@servicelane.in'], createdUserIds['arjun@servicelane.in'], createdUserIds['priya@servicelane.in'], createdUserIds['arjun@servicelane.in']][seed.assignee - 1] ?? null : null;

    await run(
      `INSERT INTO leads (id, reference_number, type, stage, customer_id, name, mobile, email, city, form_data_json, media_names_json, assigned_to, lost_reason, value_estimate, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?)`,
      [
        id,
        reference,
        seed.type,
        seed.stage,
        customerIds[seed.customer],
        CUSTOMERS[seed.customer].name,
        CUSTOMERS[seed.customer].mobile,
        CUSTOMERS[seed.customer].email,
        CUSTOMERS[seed.customer].city,
        JSON.stringify(seed.formData),
        assignee,
        seed.lostReason ?? null,
        seed.valueRupees ? toPaise(seed.valueRupees) : null,
        createdAt,
        createdAt,
      ],
    );
    leadIds.push(id);
  }

  for (const [index, task] of TASKS.entries()) {
    const id = newId('tsk');
    const createdAt = daysAgoIso(task.daysAgo, 10);
    const dueDate = daysAgoIso(-task.due, 18).slice(0, 10);
    const assigneeEmail = ['priya@servicelane.in', 'arjun@servicelane.in'][task.assignee % 2];
    await run(
      `INSERT INTO tasks (id, title, description, entity_type, entity_id, assigned_to, due_date, priority, status, created_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 'open', ?)`,
      [
        id,
        task.title,
        task.entity,
        task.entity === 'lead' ? leadIds[index % leadIds.length] : bookingIds[index % bookingIds.length],
        createdUserIds[assigneeEmail] ?? null,
        dueDate,
        task.priority,
        createdAt,
      ],
    );
  }

  for (const note of NOTES) {
    const entityIds = note.entity === 'lead' ? leadIds : bookingIds;
    await run('INSERT INTO notes (id, entity_type, entity_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, NULL, ?, ?, ?)', [
      noteId(),
      note.entity,
      entityIds[note.index % entityIds.length],
      note.author,
      note.body,
      daysAgoIso(1, 15),
    ]);
  }

  await logActivity({ actor: { id: 'seed', email: 'system', name: 'System', role: 'admin' }, action: 'seed_completed', meta: { bookings: BOOKINGS.length, leads: LEADS.length } });
  return true;
}

function noteId(): string {
  return `note_${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
}