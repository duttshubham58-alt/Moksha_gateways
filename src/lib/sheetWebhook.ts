import { CallbackInquiry, TripBooking } from '../types/travel';

export const MOKSHA_APPS_SCRIPT_CODE = `// Moksha Gateways - Google Sheet Auto-Sync Web App
// Paste into Extensions -> Apps Script in your Google Sheet, then Deploy -> Web App (Anyone)

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (payload.bookings && payload.bookings.length) {
      var bSheet = ensureTab(ss, 'Bookings', [
        'Booking Ref', 'Created At', 'Customer Name', 'Mobile', 'Email',
        'Destination', 'Trip Title', 'Type', 'Departure Date', 'Days',
        'Travellers', 'Stay Tier', 'Transport', 'Pickup City',
        'Total INR', 'Paid INR', 'Balance Due INR', 'Payment Status',
        'UTR / Transaction Ref', 'Payment Screenshot', 'Special Requests'
      ]);
      payload.bookings.forEach(function(b) {
        upsertRow(bSheet, b.bookingRef, [
          b.bookingRef, b.createdAt, b.customerName, b.customerPhone, b.customerEmail,
          b.destination, b.tripTitle, b.sourceType, b.startDate, b.days,
          b.travellers, b.stayTier, b.transport, b.pickupCity,
          b.totalAmount, b.paidAmount, b.balanceDue, b.paymentStatus,
          b.transactionRef || '-', b.paymentScreenshotName || '-', b.specialRequests || '-'
        ]);
      });
    }

    if (payload.inquiries && payload.inquiries.length) {
      var iSheet = ensureTab(ss, 'Inquiries', [
        'Inquiry ID', 'Submitted At', 'Client Name', 'Mobile',
        'Preferred Destination', 'Travel Window', 'Source'
      ]);
      payload.inquiries.forEach(function(inq) {
        upsertRow(iSheet, inq.id, [
          inq.id, inq.submittedAt, inq.name, inq.phone,
          inq.destination, inq.travelMonth, inq.source
        ]);
      });
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'Moksha Gateways Sheet Sync' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function ensureTab(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  return sheet;
}

function upsertRow(sheet, idVal, rowData) {
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === String(idVal).trim()) {
        sheet.getRange(i + 2, 1, 1, rowData.length).setValues([rowData]);
        return;
      }
    }
  }
  sheet.appendRow(rowData);
}`;

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://script.google.com/') &&
    trimmed.includes('/exec')
  );
}

export function getEnvWebhookUrl(): string {
  const val = import.meta.env.VITE_SHEETS_WEBHOOK_URL;
  return typeof val === 'string' && isValidAppsScriptUrl(val) ? val.trim() : '';
}

export async function postToAppsScriptWebhook(
  webhookUrl: string,
  payload: {
    bookings?: TripBooking[];
    inquiries?: CallbackInquiry[];
  },
): Promise<void> {
  const trimmed = webhookUrl.trim();
  if (!isValidAppsScriptUrl(trimmed)) {
    throw new Error(
      'Enter a valid Google Apps Script Web App URL starting with https://script.google.com/... and ending with /exec',
    );
  }

  const compactPayload = {
    bookings: payload.bookings?.map((b) => ({
      bookingRef: b.bookingRef,
      createdAt: b.createdAt,
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      customerEmail: b.customerEmail,
      destination: b.destination,
      tripTitle: b.tripTitle,
      sourceType: b.sourceType,
      startDate: b.startDate,
      days: b.days,
      travellers: b.travellers,
      stayTier: b.stayTier,
      transport: b.transport,
      pickupCity: b.pickupCity,
      totalAmount: b.totalAmount,
      paidAmount: b.paidAmount,
      balanceDue: b.balanceDue,
      paymentStatus: b.paymentStatus,
      transactionRef: b.transactionRef || '-',
      paymentScreenshotName: b.paymentScreenshotName || '-',
      specialRequests: b.specialRequests || '-',
    })),
    inquiries: payload.inquiries,
  };

  // Use text/plain + no-cors so Google Apps Script redirects succeed cleanly from browser without CORS preflight failures
  await fetch(trimmed, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(compactPayload),
  });
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>,
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
