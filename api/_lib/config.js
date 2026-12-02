// ============================================================
//  Bookable sessions — single source of truth for price/duration.
//  Keys must match the `sessionId` values used by the frontend
//  booking widget (see src/data.js SESSIONS entries).
// ============================================================
import { quote, PRODUCTS } from './pricing.js';

export const SESSIONS = {
  // fixedStart makes this a single shared group session (see slots.js) —
  // every buyer shares the same time slot and Meet room, though each gets
  // their own individual Calendar event pointing at it (see
  // ensureWebinarRoom/createAttendeeEvent in calendar.js).
  // soldOut: true takes the webinar off sale entirely — computeAvailableSlots
  // and create-hold both refuse it, regardless of what the frontend shows.
  // Flip back to false (or drop the field) to reopen booking.
  webinar: { name: 'Live Webinar', durationMinutes: 60, amountPaise: PRODUCTS.webinar.regularPaise, fixedStart: '2026-08-08T17:00:00+05:30', soldOut: true },
  // Regular price lives in pricing.js; offers (XMAS50 etc.) are applied
  // there too — see getAmountPaise below.
  clarity: { name: 'Clarity Call', durationMinutes: 30, amountPaise: PRODUCTS.clarity.regularPaise },
  // No slot/Calendar component at all — a straight digital-product purchase
  // fulfilled by emailing the PDF (see razorpay-webhook.js + gmail.js).
  ebook: { name: 'Behind the Field (E-book)', amountPaise: PRODUCTS.ebook.regularPaise },
};

// Deterministic Calendar event ID for the shared webinar event — lets
// calendar.js detect "this event already exists, add an attendee" vs.
// "first booking, create it" without needing separate lookup storage.
// Google's custom event IDs only allow lowercase a-v and digits.
export const WEBINAR_EVENT_ID = `bkgwebinar${new Date(SESSIONS.webinar.fixedStart).getTime()}`.replace(/[^a-v0-9]/g, '');

// Working hours (Asia/Kolkata) — adjust to match Krish's real availability.
export const AVAILABILITY = {
  timezone: 'Asia/Kolkata',
  workingDays: [0, 1, 2, 3, 4, 5, 6], // every day, including Sunday
  startHour: 9, // 9:00 — widened from 10:00 so the freebusy window covers CLARITY_FIXED_HOURS' 9am start
  endHour: 23, // 23:00
  bufferMinutes: 0, // back-to-back bookings, no gap held between calls
  daysAhead: 21, // how far into the future users can book
};

// The Clarity Call no longer offers a rolling 30-min grid — just these fixed
// IST start times per day (see generateDaySlots in slots.js). This is the
// full pool of times Krish can take a call; only some are offered each day.
export const CLARITY_FIXED_HOURS = [9, 11, 15, 19, 21]; // 9am, 11am, 3pm, 7pm, 9pm

// Limited, honest availability (Clarity Call only):
//  - Each day offers at most CLARITY_MAX_OFFERED_PER_DAY of the pool above,
//    one per period, picked deterministically from the date — the same for
//    every visitor and every reload, but varying naturally day to day.
//  - Times in the pool that aren't offered show as "unavailable", never
//    "booked". "Booked" = a paid booking in the sheet, nothing else.
//  - Once CLARITY_MAX_BOOKINGS_PER_DAY bookings (paid + live holds) exist for
//    a date, its remaining offered times become unavailable.
//  - The owner can open or close specific times without a code change in the
//    booking sheet's "Availability Overrides" tab (AVAILABILITY_OVERRIDES_RANGE):
//    columns  date (YYYY-MM-DD) | time (HH:MM, IST, or * for the whole day) | action (open|close)
//    "open" offers that time even if the rotation skipped it (and lifts the
//    daily cap by one); "close" takes it off sale.
export const CLARITY_PERIODS = [[9, 11], [15], [19, 21]]; // morning, afternoon, evening
export const CLARITY_MAX_OFFERED_PER_DAY = 3;
export const CLARITY_MAX_BOOKINGS_PER_DAY = 3;
export const AVAILABILITY_OVERRIDES_RANGE = "'Availability Overrides'!A:C";

// IST calendar dates with zero bookable slots for any non-fixed session
// (Clarity Call) — e.g. Krish is unavailable, or a date is deliberately
// closed to push bookings toward the flash-price window. The webinar is
// unaffected (it's a single fixedStart slot, not this rolling grid).
export const BLOCKED_DATES = ['2026-08-03'];

// Tiny deterministic PRNG seeded from a string (exported for slots.js) — same seed always produces
// the same sequence, so "randomly booked" hours stay stable across repeat
// requests/reloads for a given date instead of reshuffling every time.
export function seededRandom(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  return () => {
    h = (Math.imul(1103515245, h) + 12345) | 0;
    return ((h >>> 0) % 100000) / 100000;
  };
}

// Which pool hours are offered on a date: one per period (morning /
// afternoon / evening), chosen by a PRNG seeded with the date, so it is
// identical for every visitor and reload but varies from day to day.
export function offeredClarityHours(dateStr) {
  const rand = seededRandom(`offer:${dateStr}`);
  const picks = CLARITY_PERIODS.map((hours) => hours[Math.floor(rand() * hours.length)]);
  return picks.slice(0, CLARITY_MAX_OFFERED_PER_DAY).sort((a, b) => a - b);
}

// Fake "already booked" hours shown on the Clarity Call grid for social
// proof/urgency — not real bookings (those come from the live Calendar/holds
// check in slots.js). Deterministically randomized per date instead of a
// hand-curated list, so it keeps working on future dates without upkeep.
// 1-3 of CLARITY_FIXED_HOURS come back marked booked for any given date.
// Off: the brief requires truthful availability. Flip to true only with the
// owner's sign-off — it marks real, free times as "booked".
export const SIMULATED_BOOKED_SLOTS = false;

export function getFakeBookedHours(dateStr) {
  if (!SIMULATED_BOOKED_SLOTS) return [];
  const rand = seededRandom(dateStr);
  const pool = [...CLARITY_FIXED_HOURS];
  const count = 1 + Math.floor(rand() * 3);
  const picked = [];
  for (let i = 0; i < count && pool.length; i++) {
    picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  }
  return picked;
}

// How a hold works (verified against create-hold / create-payment-link):
//  - The hold starts when the buyer presses "Pay" in the details dialog
//    (create-hold runs then), not when they pick a time.
//  - The Razorpay link it leads to expires PAYMENT_LINK_TTL_MINUTES later
//    (Razorpay's minimum is 15), so nobody can pay for a stale slot.
//  - The slot stays blocked for HOLD_TTL_MINUTES, which is longer than the
//    link can be paid, so an in-flight payment can't be double-booked.
//  - A hold can only be turned into a payment link within
//    HOLD_LINKABLE_SECONDS of creation; after that a fresh hold is taken
//    (create-hold's replaceHoldId releases the old one).
// Buyer-facing copy says "about 15 minutes" — the link's real window.
export const PAYMENT_LINK_TTL_MINUTES = 16;
export const HOLD_LINKABLE_SECONDS = 90;
export const HOLD_TTL_MINUTES = 19;

export const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID;
export const SHEET_ID = process.env.GOOGLE_SHEET_ID;

// Private Vercel Blob URL holding the e-book PDF — access-controlled, only
// ever fetched server-side with BLOB_READ_WRITE_TOKEN as bearer auth (see
// ebookSource.js). Purchase/webinar-bonus emails link buyers to the in-app
// reader instead (see ebook.js), which streams pages from this source
// rather than handing out a downloadable file. Set in Vercel's env vars, not
// hardcoded, so the file can be swapped without a code deploy.
export const EBOOK_BLOB_URL = process.env.EBOOK_BLOB_URL || '';

// Column K holds userPhone, appended after the original A:J layout —
// appended, not inserted, so historical rows written before phone capture
// existed stay correctly aligned (see sheet.js COLUMNS).
// L:N (amountPaise, couponCode, fulfilment) appended after K for the same
// reason — older rows simply leave them blank. Owner: add those three
// header labels to row 1 of the booking sheet.
export const SHEET_RANGE = 'Sheet1!A:N';
export const NOTIFY_EMAIL = 'work.krishlalwani@gmail.com';

// "Let's connect" WhatsApp popup leads — a separate sheet from the booking
// sheet above (not a secret, so no env var needed; it's just the ID from
// the sheet's own URL). Must be shared as Editor with the same service
// account this file's SHEET_ID already uses, or writes to it will fail.
export const CONNECT_LEADS_SHEET_ID = '1T3Y4nlPeiLbMB__KvBYPoKkAhgffHe15oCif1Qhbxqo';
export const CONNECT_LEADS_SHEET_RANGE = 'Sheet1!A:D';

export function getSession(sessionId) {
  const session = SESSIONS[sessionId];
  if (!session) throw new Error(`Unknown sessionId: ${sessionId}`);
  return session;
}

// What to charge for a session. Delegates to pricing.js, the single source
// of truth shared with the frontend (offer codes, campaign window, stacking).
export function getAmountPaise(sessionId, couponCode, now = Date.now()) {
  getSession(sessionId);
  return quote({ productId: sessionId, code: couponCode, now }).totalPaise;
}

export function getSlotStepMinutes(sessionId) {
  return getSession(sessionId).durationMinutes;
}

// Sports & League Management enquiries (Management page → "Tell Us About
// Your League"). B2B event leads, kept apart from the "Let's connect" rows
// and from every education booking/purchase. Defaults to a dedicated
// "League Enquiries" tab inside the connect-leads spreadsheet above — that
// tab (with a header row) has to exist, or appends to it fail. Set
// LEAGUE_LEADS_SHEET_ID to route them to a different spreadsheet instead.
export const LEAGUE_LEADS_SHEET_ID = process.env.LEAGUE_LEADS_SHEET_ID || CONNECT_LEADS_SHEET_ID;
export const LEAGUE_LEADS_SHEET_RANGE = "'League Enquiries'!A:T";
// Defaults to the same inbox as booking alerts; override per environment.
export const LEAGUE_NOTIFY_EMAIL = process.env.LEAGUE_NOTIFY_EMAIL || NOTIFY_EMAIL;

// General event enquiries (homepage → "Tell Us About Your Event"). Same
// spreadsheet as league enquiries, own "Event Enquiries" tab — which (with a
// header row, see EVENT_LEAD_COLUMNS in sheet.js) has to exist, or appends
// to it fail. Alerts go to the same inbox as league enquiries.
export const EVENT_LEADS_SHEET_RANGE = "'Event Enquiries'!A:T";
