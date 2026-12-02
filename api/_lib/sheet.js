import { google } from 'googleapis';
import { getGoogleAuth } from './googleAuth.js';
import { AVAILABILITY_OVERRIDES_RANGE, SHEET_ID, SHEET_RANGE, CONNECT_LEADS_SHEET_ID, CONNECT_LEADS_SHEET_RANGE, LEAGUE_LEADS_SHEET_ID, LEAGUE_LEADS_SHEET_RANGE, EVENT_LEADS_SHEET_RANGE } from './config.js';

// Column order matches the sheet header row:
// holdId | sessionId | sessionName | slotStart | slotEnd | userName | userEmail | status | paymentLinkId | createdAt | userPhone
// userPhone (K) was added after the original A:J layout — appended at the
// end, not inserted in the middle, so every row written before phone
// capture existed stays correctly aligned under this same COLUMNS order.
// amountPaise | couponCode | fulfilment (L:N) were appended the same way.
// status: hold | paid | expired | released
// fulfilment: '' | invite_sent | invite_failed | ebook_sent | ebook_failed
const COLUMNS = ['holdId', 'sessionId', 'sessionName', 'slotStart', 'slotEnd', 'userName', 'userEmail', 'status', 'paymentLinkId', 'createdAt', 'userPhone', 'amountPaise', 'couponCode', 'fulfilment'];
const LAST_COL = 'N';

function sheetsClient() {
  return google.sheets({ version: 'v4', auth: getGoogleAuth() });
}

function rowToObject(row) {
  const obj = {};
  COLUMNS.forEach((col, i) => { obj[col] = row[i] ?? ''; });
  return obj;
}

// Returns all booking rows with their 1-indexed sheet row number (for updates).
export async function getAllBookings() {
  const sheets = sheetsClient();
  const res = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: SHEET_RANGE });
  const rows = res.data.values || [];
  // rows[0] is the header; sheet row numbers are 1-indexed, so data starts at row 2.
  return rows.slice(1).map((row, i) => ({ ...rowToObject(row), _rowNumber: i + 2 }));
}

export async function appendHold({ holdId, sessionId, sessionName, slotStart, slotEnd, userName, userEmail, userPhone }) {
  const sheets = sheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: SHEET_RANGE,
    valueInputOption: 'RAW',
    requestBody: {
      values: [[holdId, sessionId, sessionName, slotStart, slotEnd, userName, userEmail, 'hold', '', new Date().toISOString(), userPhone || '', '', '', '']],
    },
  });
}

// For flows with no pre-existing hold row (e.g. the webinar's one-click
// checkout, where Razorpay collects the buyer's details itself) — writes
// straight to 'paid' instead of going through create-hold first.
export async function appendPaidBooking({ sessionId, sessionName, slotStart, slotEnd, userName, userEmail, paymentLinkId, userPhone }) {
  const sheets = sheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: SHEET_RANGE,
    valueInputOption: 'RAW',
    requestBody: {
      values: [[`pl-${paymentLinkId}`, sessionId, sessionName, slotStart, slotEnd, userName, userEmail, 'paid', paymentLinkId, new Date().toISOString(), userPhone || '', '', '', '']],
    },
  });
}

export async function updateBookingRow(rowNumber, updates) {
  const sheets = sheetsClient();
  const current = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `Sheet1!A${rowNumber}:${LAST_COL}${rowNumber}`,
  });
  const existing = rowToObject(current.data.values?.[0] || []);
  const merged = { ...existing, ...updates };
  const values = COLUMNS.map((col) => merged[col] ?? '');
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `Sheet1!A${rowNumber}:${LAST_COL}${rowNumber}`,
    valueInputOption: 'RAW',
    requestBody: { values: [values] },
  });
}

export async function findBookingByHoldId(holdId) {
  const bookings = await getAllBookings();
  return bookings.find((b) => b.holdId === holdId) || null;
}

export async function findBookingByPaymentLinkId(paymentLinkId) {
  const bookings = await getAllBookings();
  return bookings.find((b) => b.paymentLinkId === paymentLinkId) || null;
}

// Slots currently held (payment pending, not yet expired) or already paid —
// both block the slot from being offered again.
export async function getActiveHolds() {
  const bookings = await getAllBookings();
  return bookings.filter((b) => b.status === 'hold' || b.status === 'paid');
}

// Owner-managed availability overrides (booking sheet, "Availability
// Overrides" tab — see config.js). A missing tab simply means no overrides.
// Cached briefly so a burst of availability requests reads the sheet once.
let overridesCache = null;
export async function getAvailabilityOverrides() {
  if (overridesCache && Date.now() - overridesCache.at < 60 * 1000) return overridesCache.rows;
  let rows = [];
  try {
    const sheets = sheetsClient();
    const res = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: AVAILABILITY_OVERRIDES_RANGE });
    rows = (res.data.values || [])
      .map(([date, time, action]) => ({ date: String(date || '').trim(), time: String(time || '').trim(), action: String(action || '').trim().toLowerCase() }))
      .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && (r.time === '*' || /^\d{1,2}:\d{2}$/.test(r.time)) && (r.action === 'open' || r.action === 'close'));
  } catch (err) {
    console.warn('availability overrides unavailable:', err.message);
  }
  overridesCache = { at: Date.now(), rows };
  return rows;
}

// The "Let's connect" WhatsApp popup — a separate spreadsheet from the
// booking sheet above, since these are leads, not paid bookings.
export async function appendConnectLead({ name, whatsapp, reason }) {
  const sheets = sheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: CONNECT_LEADS_SHEET_ID,
    range: CONNECT_LEADS_SHEET_RANGE,
    valueInputOption: 'RAW',
    requestBody: {
      values: [[new Date().toISOString(), name, whatsapp, reason]],
    },
  });
}

// Sports & League Management enquiries — their own tab (see config.js), so
// B2B event leads never mix with connect-popup or education rows. Column
// order matches LEAGUE_LEAD_COLUMNS, which is also the header row to use.
// RAW input keeps user text from ever being evaluated as a formula.
export const LEAGUE_LEAD_COLUMNS = [
  'submittedAt', 'leadSource', 'leadType', 'leadCategory', 'fullName', 'organization', 'email', 'phone',
  'eventType', 'stage', 'location', 'timeline', 'support', 'project', 'pageUrl',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
];

export async function appendLeagueLead(lead) {
  const sheets = sheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: LEAGUE_LEADS_SHEET_ID,
    range: LEAGUE_LEADS_SHEET_RANGE,
    valueInputOption: 'RAW',
    requestBody: { values: [LEAGUE_LEAD_COLUMNS.map((col) => lead[col] ?? '')] },
  });
}

// General event enquiries — "Event Enquiries" tab in the league-leads
// spreadsheet. Column order matches EVENT_LEAD_COLUMNS (also the header row).
export const EVENT_LEAD_COLUMNS = [
  'submittedAt', 'leadSource', 'leadType', 'leadCategory', 'fullName', 'organization', 'email', 'phone',
  'eventType', 'location', 'timeline', 'budget', 'services', 'project', 'pageUrl',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
];

export async function appendEventLead(lead) {
  const sheets = sheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: LEAGUE_LEADS_SHEET_ID,
    range: EVENT_LEADS_SHEET_RANGE,
    valueInputOption: 'RAW',
    requestBody: { values: [EVENT_LEAD_COLUMNS.map((col) => lead[col] ?? '')] },
  });
}
