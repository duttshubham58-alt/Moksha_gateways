import { CallbackInquiry, TripBooking } from '../types/travel';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export const BOOKING_SHEET_HEADERS = [
  'Booking Ref',
  'Created At',
  'Customer Name',
  'Mobile',
  'Email',
  'Destination',
  'Trip Title',
  'Type',
  'Departure Date',
  'Days',
  'Travellers',
  'Stay Tier',
  'Transport',
  'Pickup City',
  'Total INR',
  'Paid INR',
  'Balance Due INR',
  'Payment Status',
  'UTR / Transaction Ref',
  'Payment Screenshot',
  'Special Requests',
];

export const INQUIRY_SHEET_HEADERS = [
  'Inquiry ID',
  'Submitted At',
  'Client Name',
  'Mobile',
  'Preferred Destination',
  'Travel Window',
  'Source',
];

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheetNames: string[];
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

function formatRange(sheetTitle: string, cells: string): string {
  const escaped = sheetTitle.replace(/'/g, "''");
  return `'${escaped}'!${cells}`;
}

export function formatBookingRow(b: TripBooking): (string | number)[] {
  return [
    b.bookingRef,
    b.createdAt,
    b.customerName,
    b.customerPhone,
    b.customerEmail,
    b.destination,
    b.tripTitle,
    b.sourceType,
    b.startDate,
    b.days,
    b.travellers,
    b.stayTier,
    b.transport,
    b.pickupCity,
    b.totalAmount,
    b.paidAmount,
    b.balanceDue,
    b.paymentStatus,
    b.transactionRef || '-',
    b.paymentScreenshotName || '-',
    b.specialRequests || '-',
  ];
}

export function formatInquiryRow(inq: CallbackInquiry): (string | number)[] {
  return [
    inq.id,
    inq.submittedAt,
    inq.name,
    inq.phone,
    inq.destination,
    inq.travelMonth,
    inq.source,
  ];
}

async function handleApiResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
  const data = await res.json();
  if (!res.ok) {
    const message = data?.error?.message || `Google Sheets error (${res.status})`;
    if (res.status === 403) {
      throw new Error(
        `Permission denied (${message}). Ensure Google Sheets permission was granted during Sign-In and you have Editor access to this spreadsheet.`,
      );
    }
    throw new Error(message);
  }
  return data as T;
}

async function writeRangeValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  cellRange: string,
  rows: Array<Array<string | number>>,
): Promise<void> {
  const range = encodeURIComponent(formatRange(sheetTitle, cellRange));
  const res = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    },
  );
  await handleApiResponse<unknown>(res);
}

async function appendRawRows(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  rows: Array<Array<string | number>>,
): Promise<void> {
  const range = encodeURIComponent(formatRange(sheetTitle, 'A1'));
  const res = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    },
  );

  await handleApiResponse<unknown>(res);
}

export async function createMokshaSpreadsheet(
  accessToken: string,
): Promise<SpreadsheetMetadata> {
  const res = await fetch(SHEETS_API_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: 'Moksha Gateways - Bookings & Client Leads',
      },
      sheets: [
        { properties: { title: 'Bookings' } },
        { properties: { title: 'Inquiries' } },
      ],
    }),
  });

  const created = await handleApiResponse<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties: { title: string };
    sheets: Array<{ properties: { title: string } }>;
  }>(res);

  await writeRangeValues(accessToken, created.spreadsheetId, 'Bookings', 'A1:T1', [
    BOOKING_SHEET_HEADERS,
  ]);
  await writeRangeValues(accessToken, created.spreadsheetId, 'Inquiries', 'A1:G1', [
    INQUIRY_SHEET_HEADERS,
  ]);

  return {
    spreadsheetId: created.spreadsheetId,
    title: created.properties.title,
    spreadsheetUrl: created.spreadsheetUrl,
    sheetNames: created.sheets.map((s) => s.properties.title),
  };
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string,
): Promise<SpreadsheetMetadata> {
  const res = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  const data = await handleApiResponse<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties: { title: string };
    sheets: Array<{ properties: { title: string } }>;
  }>(res);

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties.title,
    spreadsheetUrl: data.spreadsheetUrl,
    sheetNames: data.sheets.map((s) => s.properties.title),
  };
}

export async function ensureMokshaTabsAndHeaders(
  accessToken: string,
  meta: SpreadsheetMetadata,
  preferredBookingTab: string,
  preferredInquiryTab: string,
): Promise<{
  meta: SpreadsheetMetadata;
  bookingTab: string;
  inquiryTab: string;
}> {
  const tabsToAdd: string[] = [];
  if (!meta.sheetNames.includes(preferredBookingTab)) {
    tabsToAdd.push(preferredBookingTab);
  }
  if (
    preferredInquiryTab !== preferredBookingTab &&
    !meta.sheetNames.includes(preferredInquiryTab)
  ) {
    tabsToAdd.push(preferredInquiryTab);
  }

  let updatedMeta = meta;
  if (tabsToAdd.length > 0) {
    const res = await fetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: tabsToAdd.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
      },
    );
    await handleApiResponse<unknown>(res);
    updatedMeta = await getSpreadsheetMetadata(accessToken, meta.spreadsheetId);
  }

  const bookingRows = await readSheetRows(
    accessToken,
    updatedMeta.spreadsheetId,
    preferredBookingTab,
  );
  if (bookingRows.length === 0) {
    await writeRangeValues(
      accessToken,
      updatedMeta.spreadsheetId,
      preferredBookingTab,
      'A1:T1',
      [BOOKING_SHEET_HEADERS],
    );
  }

  if (preferredInquiryTab !== preferredBookingTab) {
    const inquiryRows = await readSheetRows(
      accessToken,
      updatedMeta.spreadsheetId,
      preferredInquiryTab,
    );
    if (inquiryRows.length === 0) {
      await writeRangeValues(
        accessToken,
        updatedMeta.spreadsheetId,
        preferredInquiryTab,
        'A1:G1',
        [INQUIRY_SHEET_HEADERS],
      );
    }
  }

  return {
    meta: updatedMeta,
    bookingTab: preferredBookingTab,
    inquiryTab: preferredInquiryTab,
  };
}

export async function readSheetRows(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
): Promise<string[][]> {
  const range = encodeURIComponent(formatRange(sheetTitle, 'A1:T500'));
  const res = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  const data = await handleApiResponse<{ values?: string[][] }>(res);
  return data.values || [];
}

export async function upsertBookingToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  booking: TripBooking,
): Promise<void> {
  const existing = await readSheetRows(accessToken, spreadsheetId, sheetTitle);
  if (existing.length === 0) {
    await writeRangeValues(accessToken, spreadsheetId, sheetTitle, 'A1:T1', [
      BOOKING_SHEET_HEADERS,
    ]);
    await appendRawRows(accessToken, spreadsheetId, sheetTitle, [
      formatBookingRow(booking),
    ]);
    return;
  }

  const matchIdx = existing.findIndex(
    (row, idx) => idx > 0 && row[0]?.trim() === booking.bookingRef,
  );
  if (matchIdx > 0) {
    const rowNumber = matchIdx + 1;
    await writeRangeValues(
      accessToken,
      spreadsheetId,
      sheetTitle,
      `A${rowNumber}:T${rowNumber}`,
      [formatBookingRow(booking)],
    );
    return;
  }

  await appendRawRows(accessToken, spreadsheetId, sheetTitle, [
    formatBookingRow(booking),
  ]);
}

export async function appendBookingToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  booking: TripBooking,
): Promise<void> {
  return upsertBookingToSheet(accessToken, spreadsheetId, sheetTitle, booking);
}

export async function appendInquiryToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  inquiry: CallbackInquiry,
): Promise<void> {
  const existing = await readSheetRows(accessToken, spreadsheetId, sheetTitle);
  if (existing.length === 0) {
    await writeRangeValues(accessToken, spreadsheetId, sheetTitle, 'A1:G1', [
      INQUIRY_SHEET_HEADERS,
    ]);
    await appendRawRows(accessToken, spreadsheetId, sheetTitle, [
      formatInquiryRow(inquiry),
    ]);
    return;
  }

  const matchIdx = existing.findIndex(
    (row, idx) => idx > 0 && row[0]?.trim() === inquiry.id,
  );
  if (matchIdx > 0) {
    const rowNumber = matchIdx + 1;
    await writeRangeValues(
      accessToken,
      spreadsheetId,
      sheetTitle,
      `A${rowNumber}:G${rowNumber}`,
      [formatInquiryRow(inquiry)],
    );
    return;
  }

  await appendRawRows(accessToken, spreadsheetId, sheetTitle, [
    formatInquiryRow(inquiry),
  ]);
}

export async function batchSyncPending(
  accessToken: string,
  spreadsheetId: string,
  bookingSheetTitle: string,
  inquirySheetTitle: string,
  bookings: TripBooking[],
  inquiries: CallbackInquiry[],
): Promise<void> {
  if (bookings.length > 0) {
    const existing = await readSheetRows(
      accessToken,
      spreadsheetId,
      bookingSheetTitle,
    );
    if (existing.length === 0) {
      await writeRangeValues(
        accessToken,
        spreadsheetId,
        bookingSheetTitle,
        'A1:T1',
        [BOOKING_SHEET_HEADERS],
      );
      await appendRawRows(
        accessToken,
        spreadsheetId,
        bookingSheetTitle,
        bookings.map(formatBookingRow),
      );
    } else {
      const toAppend: Array<Array<string | number>> = [];
      for (const b of bookings) {
        const matchIdx = existing.findIndex(
          (row, idx) => idx > 0 && row[0]?.trim() === b.bookingRef,
        );
        if (matchIdx > 0) {
          const rowNumber = matchIdx + 1;
          await writeRangeValues(
            accessToken,
            spreadsheetId,
            bookingSheetTitle,
            `A${rowNumber}:T${rowNumber}`,
            [formatBookingRow(b)],
          );
        } else {
          toAppend.push(formatBookingRow(b));
        }
      }
      if (toAppend.length > 0) {
        await appendRawRows(
          accessToken,
          spreadsheetId,
          bookingSheetTitle,
          toAppend,
        );
      }
    }
  }

  if (inquiries.length > 0) {
    const existingInq = await readSheetRows(
      accessToken,
      spreadsheetId,
      inquirySheetTitle,
    );
    if (existingInq.length === 0) {
      await writeRangeValues(
        accessToken,
        spreadsheetId,
        inquirySheetTitle,
        'A1:G1',
        [INQUIRY_SHEET_HEADERS],
      );
      await appendRawRows(
        accessToken,
        spreadsheetId,
        inquirySheetTitle,
        inquiries.map(formatInquiryRow),
      );
    } else {
      const toAppend: Array<Array<string | number>> = [];
      for (const inq of inquiries) {
        const matchIdx = existingInq.findIndex(
          (row, idx) => idx > 0 && row[0]?.trim() === inq.id,
        );
        if (matchIdx > 0) {
          const rowNumber = matchIdx + 1;
          await writeRangeValues(
            accessToken,
            spreadsheetId,
            inquirySheetTitle,
            `A${rowNumber}:G${rowNumber}`,
            [formatInquiryRow(inq)],
          );
        } else {
          toAppend.push(formatInquiryRow(inq));
        }
      }
      if (toAppend.length > 0) {
        await appendRawRows(
          accessToken,
          spreadsheetId,
          inquirySheetTitle,
          toAppend,
        );
      }
    }
  }
}
