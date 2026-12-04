/**
 * ServiceLane -> Google Sheets bridge.
 *
 * Deploy this script as a Web App (Execute as: Me, Who has access: Anyone) and
 * paste the deployment URL into GOOGLE_SHEETS_WEBHOOK_URL on the API.
 * Set the same secret in the Script Properties as SHEETS_TOKEN and in
 * GOOGLE_SHEETS_TOKEN so the API can authenticate.
 *
 * The sheet gets one row per booking. The reference number is the key: a
 * booking that changes status or payment is updated in place rather than
 * appended twice.
 */

const SHEET_NAME = 'Bookings';

const HEADERS = [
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
];

const COLUMNS = {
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
    const incoming = payload.bookings || (payload.booking ? [payload.booking] : []);
    if (!incoming.length) {
      return json({ ok: false, error: 'missing booking' });
    }

    const sheet = targetSheet();
    ensureHeader(sheet);
    const lastRow = sheet.getLastRow();
    const referenceColumn = HEADERS.indexOf('Reference') + 1;
    const existing = new Map();

    if (lastRow > 1) {
      const references = sheet.getRange(2, referenceColumn, lastRow - 1, 1).getValues();
      for (let i = 0; i < references.length; i += 1) {
        existing.set(String(references[i][0]).trim(), i + 2);
      }
    }

    let appended = 0;
    let updated = 0;

    incoming.forEach(function (booking) {
      if (!booking || !booking.reference) return;
      const values = HEADERS.map(function (header) {
        if (header === 'Status') return booking.statusLabel || booking.status || '';
        if (header === 'Custom Quotation') return booking.hasUnpricedItems ? 'Yes' : 'No';
        const key = Object.keys(COLUMNS).find(function (k) {
          return COLUMNS[k] === header;
        });
        return key ? booking[key] : '';
      });

      const row = existing.get(String(booking.reference).trim());
      if (row) {
        sheet.getRange(row, 1, 1, HEADERS.length).setValues([values]);
        updated += 1;
      } else {
        sheet.appendRow(values);
        existing.set(String(booking.reference).trim(), sheet.getLastRow());
        appended += 1;
      }
    });

    return json({ ok: true, action: 'upsert', appended: appended, updated: updated });
  } catch (error) {
    return json({ ok: false, error: String(error && error.message ? error.message : error) });
  }
}

function targetSheet() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  const spreadsheet = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (sheet) return sheet;
  return spreadsheet.insertSheet(SHEET_NAME);
}

function ensureHeader(sheet) {
  if (sheet.getLastRow() > 0) return;
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.setFrozenRows(1);
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
