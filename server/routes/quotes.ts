import { Router } from 'express';
import type { ConstructionQuoteFormData, CustomCleaningFormData } from '../../src/types';
import { all, get, run } from '../db';
import { leadDTO, type CustomerRow, type LeadRow } from '../dto';
import { badRequest, created, newId, nowIso, ok, uniqueReference } from '../util';
import { logActivity } from '../activity';
import { syncLeadToSheet } from '../googleSheets';

export const quotesRouter = Router();

type LeadType = 'custom_cleaning' | 'construction_quote' | 'contact' | 'callback';

function normaliseMobile(mobile: string): string {
  return mobile.replace(/\D/g, '').slice(-10);
}

function nonEmpty(value: unknown): string | null {
  const s = String(value ?? '').trim();
  return s ? s : null;
}

function validOptionalEmail(raw: unknown): string | undefined {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return undefined;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) {
    throw badRequest('Please enter a valid email address');
  }
  return s;
}

async function upsertCustomer(input: { name: string; mobile: string; email?: string; city?: string; locality?: string; pinCode?: string }): Promise<CustomerRow> {
  const mobile = normaliseMobile(input.mobile);
  if (mobile.length !== 10) throw badRequest('A valid 10-digit mobile number is required');
  const now = nowIso();
  const email = nonEmpty(input.email);
  const city = nonEmpty(input.city);
  const locality = nonEmpty(input.locality);
  const pinCode = nonEmpty(input.pinCode);
  const existing = await get<CustomerRow>('SELECT * FROM customers WHERE mobile = ?', [mobile]);
  if (existing) {
    await run('UPDATE customers SET name = ?, email = COALESCE(?, email), city = COALESCE(?, city), locality = COALESCE(?, locality), pin_code = COALESCE(?, pin_code), updated_at = ? WHERE id = ?', [
      input.name.trim(),
      email,
      city,
      locality,
      pinCode,
      now,
      existing.id,
    ]);
    return (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [existing.id])) as CustomerRow;
  }
  const id = newId('cus');
  await run('INSERT INTO customers (id, name, email, mobile, city, locality, pin_code, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    id,
    input.name.trim(),
    email,
    mobile,
    city,
    locality,
    pinCode,
    now,
    now,
  ]);
  return (await get<CustomerRow>('SELECT * FROM customers WHERE id = ?', [id])) as CustomerRow;
}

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
  const ref = await uniqueReference('LD', async (candidate) => (await get('SELECT id FROM leads WHERE reference_number = ?', [candidate])) !== undefined);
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
  await syncLeadToSheet(id);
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
  const lead = await createLead({ type, ...payload });
  created(res, { lead: leadDTO(lead) });
}

quotesRouter.post('/custom-cleaning', async (req, res, next) => {
  try {
    const data = req.body?.data as CustomCleaningFormData | undefined;
    const fullName = String(data?.fullName ?? '').trim();
    if (!fullName || !data?.mobile) {
      res.status(400).json({ error: 'Name and mobile number are required' });
      return;
    }
    const email = validOptionalEmail(data.email);
    await handleLeadCreation('custom_cleaning', res, {
      name: fullName,
      mobile: data.mobile,
      email,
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
    const fullName = String(data?.fullName ?? '').trim();
    if (!fullName || !data?.mobile) {
      res.status(400).json({ error: 'Name and mobile number are required' });
      return;
    }
    const email = validOptionalEmail(data.email);
    await handleLeadCreation('construction_quote', res, {
      name: fullName,
      mobile: data.mobile,
      email,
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
      email: validOptionalEmail(body.email),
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