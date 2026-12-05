/**
 * ServiceLane -> Google Sheets bridge.
 *
 * Deploy this script as a Web App (Execute as: Me, Who has access: Anyone) and
 * paste the deployment URL into GOOGLE_SHEETS_WEBHOOK_URL on the API.
 * Set the same secret in the Script Properties as SHEETS_TOKEN and in
 * GOOGLE_SHEETS_TOKEN so the API can authenticate.
 *
 * The spreadsheet gets two tabs: one row per booking on "Bookings" and one per
 * enquiry on "Leads". The reference number is the key: a record that changes
 * status or stage is updated in place rather than appended twice.
 */

const SHEETS = {
  bookings: {
    name: 'Bookings',
    headers: [
      'Reference',
      'Created At',
      'Last Updated',
      'Status',
      'Payment Status',
      'Payment Method',
      'Payment Mode',
      'Razorpay Order ID',
      'Razorpay Payment ID',
      'Customer Name',
      'Mobile',
      'Email',
      'City',
      'Locality',
      'PIN Code',
      'Address',
      'Services',
      'Service Count',
      'Subtotal (INR)',
      'Tax (INR)',
      'Discount (INR)',
      'Total (INR)',
      'Custom Quotation',
      'Assigned To',
      'Source',
      'Booking Notes',
      'Confirmed At',
      'Completed At',
      'Cancelled At',
    ],
    columns: {
      reference: 'Reference',
      createdAt: 'Created At',
      updatedAt: 'Last Updated',
      status: 'Status',
      statusLabel: 'Status',
      paymentStatus: 'Payment Status',
      paymentMethod: 'Payment Method',
      paymentMode: 'Payment Mode',
      razorpayOrderId: 'Razorpay Order ID',
      razorpayPaymentId: 'Razorpay Payment ID',
      customerName: 'Customer Name',
      mobile: 'Mobile',
      email: 'Email',
      city: 'City',
      locality: 'Locality',
      pinCode: 'PIN Code',
      address: 'Address',
      services: 'Services',
      serviceCount: 'Service Count',
      subtotal: 'Subtotal (INR)',
      tax: 'Tax (INR)',
      discount: 'Discount (INR)',
      total: 'Total (INR)',
      hasUnpricedItems: 'Custom Quotation',
      assignedTo: 'Assigned To',
      source: 'Source',
      notes: 'Booking Notes',
      confirmedAt: 'Confirmed At',
      completedAt: 'Completed At',
      cancelledAt: 'Cancelled At',
    },
    decorate: function (record, header) {
      if (header === 'Status') return record.statusLabel || record.status || '';
      if (header === 'Custom Quotation') return record.hasUnpricedItems ? 'Yes' : 'No';
      return undefined;
    },
  },
  leads: {
    name: 'Leads',
    headers: [
      'Reference',
      'Created At',
      'Last Updated',
      'Stage',
      'Enquiry Type',
      'Name',
      'Mobile',
      'Email',
      'City',
      'Details',
      'Photos',
      'Assigned To',
      'Lost Reason',
      'Value Estimate (INR)',
      'Won Booking',
    ],
    columns: {
      reference: 'Reference',
      createdAt: 'Created At',
      updatedAt: 'Last Updated',
      stage: 'Stage',
      stageLabel: 'Stage',
      type: 'Enquiry Type',
      typeLabel: 'Enquiry Type',
      name: 'Name',
      mobile: 'Mobile',
      email: 'Email',
      city: 'City',
      details: 'Details',
      mediaCount: 'Photos',
      assignedTo: 'Assigned To',
      lostReason: 'Lost Reason',
      valueEstimate: 'Value Estimate (INR)',
      wonBooking: 'Won Booking',
    },
    decorate: function (record, header) {
      if (header === 'Stage') return record.stageLabel || record.stage || '';
      if (header === 'Enquiry Type') return record.typeLabel || record.type || '';
      return undefined;
    },
  },
};

function doPost(e) {
  try {
    const secret = PropertiesService.getScriptProperties().getProperty('SHEETS_TOKEN');
    if (!secret) {
      return json({ ok: false, error: 'SHEETS_TOKEN is not set in script properties' });
    }
    const headers = e.requestHeaders || {};
    const provided = (e.parameter && e.parameter.token) || headers['x-sheets-token'] || '';
    if (provided !== secret) {
      return json({ ok: false, error: 'unauthorised' });
    }

    const payload = JSON.parse(e.postData.contents);
    const result = { ok: true, action: 'upsert' };
    let handled = false;

    Object.keys(SHEETS).forEach(function (key) {
      const incoming = payload[key] || (payload[key.slice(0, -1)] ? [payload[key.slice(0, -1)]] : []);
      if (!incoming.length) return;
      handled = true;
      result[key] = upsertRows(key, incoming);
    });

    if (!handled) return json({ ok: false, error: 'missing booking or lead' });
    return json(result);
  } catch (error) {
    return json({ ok: false, error: String(error && error.message ? error.message : error) });
  }
}

function upsertRows(kind, incoming) {
  const config = SHEETS[kind];
  const sheet = targetSheet(config.name);
  ensureHeader(sheet, config.headers);
  const lastRow = sheet.getLastRow();
  const referenceColumn = config.headers.indexOf('Reference') + 1;
  const existing = new Map();

  if (lastRow > 1) {
    const references = sheet.getRange(2, referenceColumn, lastRow - 1, 1).getValues();
    for (let i = 0; i < references.length; i += 1) {
      existing.set(String(references[i][0]).trim(), i + 2);
    }
  }

  let appended = 0;
  let updated = 0;

  incoming.forEach(function (record) {
    if (!record || !record.reference) return;
    const values = config.headers.map(function (header) {
      const decorated = config.decorate(record, header);
      if (decorated !== undefined) return decorated;
      const key = Object.keys(config.columns).find(function (name) {
        return config.columns[name] === header;
      });
      return key ? record[key] : '';
    });

    const row = existing.get(String(record.reference).trim());
    if (row) {
      sheet.getRange(row, 1, 1, config.headers.length).setValues([values]);
      updated += 1;
    } else {
      sheet.appendRow(values);
      existing.set(String(record.reference).trim(), sheet.getLastRow());
      appended += 1;
    }
  });

  return { appended: appended, updated: updated };
}

function targetSheet(name) {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  const spreadsheet = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(name);
  if (sheet) return sheet;
  return spreadsheet.insertSheet(name);
}

function ensureHeader(sheet, headers) {
  if (sheet.getLastRow() > 0) return;
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
