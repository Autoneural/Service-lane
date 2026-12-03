import { Router } from 'express';
import type { ConstructionQuoteFormData, CustomCleaningFormData } from '../../src/types';
import { all, get, run } from '../db';
import { leadDTO, type CustomerRow, type LeadRow } from '../dto';
import { created, newId, nowIso, ok, reference } from '../util';
import { logActivity } from '../activity';

export const quotesRouter = Router();

type LeadType = 'custom_cleaning' | 'construction_quote' | 'contact' | 'callback';

function normaliseMobile(mobile: string): string {
  return mobile.replace(/\D/g, '').slice(-10);
}

async function upsertCustomer(input: { name: string; mobile: string; email?: string; city?: string; locality?: string; pinCode?: string }): Promise<CustomerRow> {
  const mobile = normaliseMobile(input.mobile);
  if (mobile.length !== 10) throw new Error('A valid 10-digit mobile number is required');
  const now = nowIso();
  const existing = await get<CustomerRow>('SELECT * FROM customers WHERE mobile = ?', [mobile]);
  if (existing) {
    await run('UPDATE customers SET name = ?, email = COALESCE(?, email), city = COALESCE(?, city), locality = COALESCE(?, locality), pin_code = COALESCE(?, pin_code), updated_at = ? WHERE id = ?', [
      input.name.trim(),
      input.email ?? null,
      input.city ?? null,
      input.locality ?? null,
      input.pinCode ?? null,
      now,
      existing.id,
    ]);
    return (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [existing.id])) as CustomerRow;
  }
  const id = newId('cus');
  await run('INSERT INTO customers (id, name, email, mobile, city, locality, pin_code, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    id,
    input.name.trim(),
    input.email ?? null,
    mobile,
    input.city ?? null,
    input.locality ?? null,
    input.pinCode ?? null,
    now,
    now,
  ]);
  return (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [id])) as CustomerRow;
}

/** Retries reference() until isTaken() reports it is free, awaiting the check. */
async function uniqueReferenceAsync(
  prefix: Parameters<typeof reference>[0],
  isTaken: (candidate: string) => Promise<boolean>,
): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = reference(prefix, attempt === 0 ? undefined : 100000 + Math.floor(Math.random() * 900000));
    if (!(await isTaken(candidate))) return candidate;
  }
  return reference(prefix, Math.floor(1000000000 + Math.random() * 900000000));
}

/** Every enquiry becomes a CRM lead in stage "new". */
async function createLead(input: {
  type: LeadType;
  name: string;
  mobile: string;
  email?: string;
  city?: string;
  locality?: string;
  pinCode?: string;
  formData: Record<string, unknown>;
  mediaNames?: string[];
  valueEstimatePaise?: number | null;
}): Promise<LeadRow> {
  const customer = await upsertCustomer({
    name: input.name,
    mobile: input.mobile,
    email: input.email,
    city: input.city,
    locality: input.locality,
    pinCode: input.pinCode,
  });
  const id = newId('lead');
  const ref = await uniqueReferenceAsync('LD', async (candidate) => (await get('SELECT id FROM leads WHERE reference_number = ?', [candidate])) !== undefined);
  const now = nowIso();
  await run(
    `INSERT INTO leads (id, reference_number, type, stage, customer_id, name, mobile, email, city,
      form_data_json, media_names_json, value_estimate, created_at, updated_at)
     VALUES (?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ref,
      input.type,
      customer.id,
      input.name.trim(),
      normaliseMobile(input.mobile),
      input.email?.trim() ?? null,
      input.city ?? null,
      JSON.stringify(input.formData),
      JSON.stringify(input.mediaNames ?? []),
      input.valueEstimatePaise ?? null,
      now,
      now,
    ],
  );
  await run("UPDATE customers SET updated_at = ? WHERE id = ?", [now, customer.id]);
  await logActivity({
    entityType: 'lead',
    entityId: id,
    action: 'lead_created',
    meta: { type: input.type, reference: ref },
  });
  return (await get<LeadRow>('SELECT * FROM leads WHERE id = ?', [id])) as LeadRow;
}

async function handleLeadCreation(
  type: LeadType,
  res: import('express').Response,
  payload: Omit<Parameters<typeof createLead>[0], 'type'>,
): Promise<void> {
  try {
    const lead = await createLead({ type, ...payload });
    created(res, { lead: leadDTO(lead) });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
}

quotesRouter.post('/custom-cleaning', async (req, res, next) => {
  try {
    const data = req.body?.data as CustomCleaningFormData | undefined;
    if (!data?.fullName || !data?.mobile) {
      res.status(400).json({ error: 'Name and mobile number are required' });
      return;
    }
    await handleLeadCreation('custom_cleaning', res, {
      name: data.fullName,
      mobile: data.mobile,
      email: data.email,
      city: data.city,
      locality: data.locality,
      pinCode: data.pinCode,
      formData: {
        propertyAddress: data.propertyAddress,
        propertyType: data.propertyType,
        approxAreaSqFt: data.approxAreaSqFt,
        floors: data.floors,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        balconies: data.balconies,
        furnishingStatus: data.furnishingStatus,
        occupancyStatus: data.occupancyStatus,
        cleaningRequirements: data.cleaningRequirements,
        customDescription: data.customDescription,
        preferredDate: data.preferredDate,
        preferredTime: data.preferredTime,
        urgency: data.urgency,
        photoCount: data.mediaFiles?.length ?? 0,
        mediaNames: data.mediaFiles?.map((f) => f.name) ?? [],
      },
      mediaNames: data.mediaFiles?.map((f) => f.name) ?? [],
    });
  } catch (error) {
    next(error);
  }
});

quotesRouter.post('/construction', async (req, res, next) => {
  try {
    const data = req.body?.data as ConstructionQuoteFormData | undefined;
    if (!data?.fullName || !data?.mobile) {
      res.status(400).json({ error: 'Name and mobile number are required' });
      return;
    }
    await handleLeadCreation('construction_quote', res, {
      name: data.fullName,
      mobile: data.mobile,
      email: data.email,
      city: data.projectLocation,
      formData: {
        projectLocation: data.projectLocation,
        propertyType: data.propertyType,
        projectType: data.projectType,
        approxAreaSqFt: data.approxAreaSqFt,
        currentCondition: data.currentCondition,
        workDescription: data.workDescription,
        budgetRange: data.budgetRange,
        expectedStartDate: data.expectedStartDate,
        expectedTimeline: data.expectedTimeline,
        photoCount: data.projectPhotos?.length ?? 0,
        photoNames: data.projectPhotos?.map((f) => f.name) ?? [],
        designDocNames: data.designDocNames ?? [],
      },
      mediaNames: [...(data.projectPhotos?.map((f) => f.name) ?? []), ...(data.designDocNames ?? [])],
    });
  } catch (error) {
    next(error);
  }
});

quotesRouter.post('/contact', async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const name = String(body.name ?? '').trim();
    const mobile = String(body.mobile ?? '').trim();
    if (!name || !mobile) {
      res.status(400).json({ error: 'Name and mobile number are required' });
      return;
    }
    await handleLeadCreation('contact', res, {
      name,
      mobile,
      email: body.email ? String(body.email) : undefined,
      formData: { subject: body.subject ?? 'General enquiry', message: body.message ?? '' },
    });
  } catch (error) {
    next(error);
  }
});

quotesRouter.post('/callback', async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const name = String(body.name ?? '').trim();
    const mobile = String(body.mobile ?? '').trim();
    if (!name || !mobile) {
      res.status(400).json({ error: 'Name and mobile number are required' });
      return;
    }
    await handleLeadCreation('callback', res, {
      name,
      mobile,
      formData: { interest: body.interest ?? 'General', preferredTime: body.preferredTime ?? '' },
    });
  } catch (error) {
    next(error);
  }
});

/** Customer-facing lead tracking. */
quotesRouter.get('/track', async (req, res, next) => {
  try {
    const ref = String(req.query.reference ?? '').trim().toUpperCase();
    const mobile = normaliseMobile(String(req.query.mobile ?? ''));
    if (!ref || mobile.length !== 10) {
      res.status(400).json({ error: 'Reference number and 10-digit mobile are required' });
      return;
    }
    const lead = await get<LeadRow>('SELECT * FROM leads WHERE reference_number = ?', [ref]);
    if (!lead || (lead.mobile ?? '') !== mobile) {
      res.status(404).json({ error: 'No enquiry found for that reference and mobile' });
      return;
    }
    const notes = await all<{ id: string; body: string; author_name: string | null; created_at: string }>(
      "SELECT id, body, author_name, created_at FROM notes WHERE entity_type = 'lead' AND entity_id = ? AND author_id IS NOT NULL ORDER BY created_at DESC",
      [lead.id],
    );
    ok(res, { lead: leadDTO(lead), updates: notes });
  } catch (error) {
    next(error);
  }
});