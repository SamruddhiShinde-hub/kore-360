import { AVAILABILITY, BLOCKED_DATES, CLARITY_FIXED_HOURS, CLARITY_OPEN_SLOTS, SAME_DAY_NOTICE_MINUTES, CLARITY_MAX_BOOKINGS_PER_DAY, HOLD_TTL_MINUTES, getSession, getSlotStepMinutes, offeredClarityHours, simulatedBookedClarityHours } from './config.js';
import { getBusyIntervals } from './calendar.js';
import { getActiveHolds, getAvailabilityOverrides } from './sheet.js';

const IST_OFFSET = '+05:30';
const MIN_NOTICE_MINUTES = 120; // don't offer slots starting within the next 2 hours

function istDate(dateStr, hour, minute) {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return new Date(`${dateStr}T${hh}:${mm}:00${IST_OFFSET}`);
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function isHoldExpired(hold) {
  if (hold.status !== 'hold') return false;
  const created = new Date(hold.createdAt).getTime();
  return Date.now() - created > HOLD_TTL_MINUTES * 60 * 1000;
}

// dateStr is an IST calendar date. Anchoring at UTC noon (rather than IST
// midnight, which is still the *previous* UTC calendar day since IST is
// UTC+5:30) is what makes getUTCDay() actually match dateStr's real weekday.
function dayOfWeek(dateStr) {
  return new Date(`${dateStr}T12:00:00Z`).getUTCDay();
}

function istHour(ms) {
  const hourStr = new Date(ms).toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' });
  return parseInt(hourStr, 10) % 24;
}

export { offeredClarityHours };

const hhmm = (h, m = 0) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

// Clarity Call day plan with three display states per time:
//   available   — offered and free; the only state that can be booked
//   booked      — a paid booking in the sheet occupies it, or it isn't
//                 offered and is displayed as booked (see
//                 simulatedBookedClarityHours in config.js)
//   unavailable — not offered today, closed by the owner, Krish is busy in
//                 Calendar, someone's payment is in progress, or the day has
//                 reached its booking cap
export function clarityDayPlan({ dateStr, busy, activeHolds, overrides = [], earliestStart, durationMs }) {
  const codeOpened = CLARITY_OPEN_SLOTS.filter((o) => o.date === dateStr);
  const today = [...overrides, ...codeOpened.map((o) => ({ ...o, action: 'open' }))].filter((o) => o.date === dateStr);
  const shortNotice = new Set(codeOpened.map((o) => o.time.padStart(5, '0')));
  const shortNoticeStart = earliestStart - (MIN_NOTICE_MINUTES - SAME_DAY_NOTICE_MINUTES) * 60 * 1000;
  const dayClosed = today.some((o) => o.time === '*' && o.action === 'close');
  // Opened times must sit inside the hours the Calendar busy check covers.
  const inWindow = (t) => { const mins = toMinutes(t); return mins >= AVAILABILITY.startHour * 60 && mins + durationMs / 60000 <= AVAILABILITY.endHour * 60; };
  const opened = today.filter((o) => o.action === 'open' && o.time !== '*').map((o) => o.time.padStart(5, '0')).filter(inWindow);
  const closed = new Set(today.filter((o) => o.action === 'close' && o.time !== '*').map((o) => o.time.padStart(5, '0')));

  const offered = new Set(offeredClarityHours(dateStr).map((h) => hhmm(h)));
  const shownBooked = new Set(simulatedBookedClarityHours(dateStr).map((h) => hhmm(h)));
  opened.forEach((t) => offered.add(t));
  closed.forEach((t) => offered.delete(t));

  const candidates = [...new Set([...CLARITY_FIXED_HOURS.map((h) => hhmm(h)), ...opened])].sort((a, b) => toMinutes(a) - toMinutes(b));

  const dayStart = istDate(dateStr, 0, 0).getTime();
  const dayEnd = dayStart + 24 * 60 * 60 * 1000;
  const dayBookings = activeHolds.filter((h) => { const t = new Date(h.slotStart).getTime(); return t >= dayStart && t < dayEnd; });
  const cap = CLARITY_MAX_BOOKINGS_PER_DAY + opened.length;
  const capReached = dayBookings.length >= cap;

  const slots = [];
  for (const t of candidates) {
    const [h, m] = t.split(':').map(Number);
    const start = istDate(dateStr, h, m).getTime();
    const end = start + durationMs;
    if (start < (shortNotice.has(t) ? shortNoticeStart : earliestStart)) continue; // inside the notice window: never offered

    const hit = (list) => list.find((x) => overlaps(start, end, new Date(x.slotStart).getTime(), new Date(x.slotEnd).getTime()));
    const holder = hit(activeHolds);
    let state;
    if (holder && holder.status === 'paid') state = 'booked';
    else if (!offered.has(t) && shownBooked.has(t)) state = 'booked';
    else if (dayClosed || !offered.has(t)) state = 'unavailable';
    else if (holder) state = 'unavailable'; // a payment is in progress
    else if (busy.some((b) => overlaps(start, end, new Date(b.start).getTime(), new Date(b.end).getTime()))) state = 'unavailable';
    else if (capReached) state = 'unavailable';
    else state = 'available';
    slots.push({ time: new Date(start).toISOString(), state, booked: state === 'booked' });
  }
  return slots;
}

// Shared by both the single-day and range computations below, once busy/hold
// data has already been fetched for whatever window covers dateStr. Each slot
// carries `state` ('available' | 'booked' | 'unavailable'); `booked` is kept
// for older callers. Slots within the minimum-notice window are omitted.
function generateDaySlotsDetailed({ dateStr, sessionId, session, busy, activeHolds, overrides, earliestStart }) {
  if (BLOCKED_DATES.includes(dateStr)) return [];
  if (!AVAILABILITY.workingDays.includes(dayOfWeek(dateStr))) return [];

  const durationMs = session.durationMinutes * 60 * 1000;
  if (sessionId === 'clarity') return clarityDayPlan({ dateStr, busy, activeHolds, overrides, earliestStart, durationMs });

  const windowStart = istDate(dateStr, AVAILABILITY.startHour, 0).getTime();
  const windowEnd = istDate(dateStr, AVAILABILITY.endHour, 0).getTime();
  const stepMs = (getSlotStepMinutes(sessionId) + AVAILABILITY.bufferMinutes) * 60 * 1000;
  const slots = [];
  for (let start = windowStart; start + durationMs <= windowEnd; start += stepMs) {
    const end = start + durationMs;
    if (start < earliestStart) continue;
    const taken = busy.some((b) => overlaps(start, end, new Date(b.start).getTime(), new Date(b.end).getTime()))
      || activeHolds.some((h) => overlaps(start, end, new Date(h.slotStart).getTime(), new Date(h.slotEnd).getTime()));
    slots.push({ time: new Date(start).toISOString(), state: taken ? 'booked' : 'available', booked: taken });
  }
  return slots;
}

// What the booking calendars receive. Owner, 24 Dec 2026: times that can't be
// booked are taken by people who have booked them, so every one shows as
// booked. `unavailableSlots` stays (always empty) for already-loaded pages.
export function publicSlots(slots) {
  return {
    slots: slots.filter((s) => s.state === 'available').map((s) => s.time),
    bookedSlots: slots.filter((s) => s.state !== 'available').map((s) => s.time),
    unavailableSlots: [],
  };
}

// Available-only view, for callers that just need bookable start times (slot
// validation on hold creation, the day-strip "does this day have openings"
// check).
function generateDaySlots(args) {
  return generateDaySlotsDetailed(args).filter((s) => s.state === 'available').map((s) => s.time);
}

// Returns an array of ISO start-time strings available for the given session on the given date.
export async function computeAvailableSlots(sessionId, dateStr) {
  const session = getSession(sessionId);
  if (session.soldOut) return [];

  if (session.fixedStart) {
    // Shared group session (e.g. the webinar) — always the same single slot,
    // not the rolling per-booking grid below. Every buyer joins the same
    // Calendar event, so this deliberately skips the busy/hold checks that
    // exist to stop Krish's personal time being double-booked.
    const start = new Date(session.fixedStart);
    const startDateStr = start.toLocaleDateString('en-CA', { timeZone: AVAILABILITY.timezone });
    if (dateStr !== startDateStr) return [];
    if (start.getTime() < Date.now() + MIN_NOTICE_MINUTES * 60 * 1000) return [];
    return [start.toISOString()];
  }

  const windowStart = istDate(dateStr, AVAILABILITY.startHour, 0);
  const windowEnd = istDate(dateStr, AVAILABILITY.endHour, 0);

  const [busy, holds, overrides] = await Promise.all([
    getBusyIntervals(windowStart.toISOString(), windowEnd.toISOString()),
    getActiveHolds(),
    sessionId === 'clarity' ? getAvailabilityOverrides() : [],
  ]);
  const activeHolds = holds.filter((h) => h.status === 'paid' || !isHoldExpired(h));
  const earliestStart = Date.now() + MIN_NOTICE_MINUTES * 60 * 1000;

  return generateDaySlots({ dateStr, sessionId, session, busy, activeHolds, overrides, earliestStart });
}

// Detailed variants of the two functions above, for the frontend pickers —
// these show already-booked slots (greyed out, unselectable) instead of
// silently omitting them. `fixedStart` sessions never have a taken slot to
// show (a fresh Calendar event is created per buyer), so those just wrap the
// available-only result with booked: false.
export async function computeSlotsDetailed(sessionId, dateStr) {
  const session = getSession(sessionId);

  if (session.fixedStart) {
    const slots = await computeAvailableSlots(sessionId, dateStr);
    return slots.map((time) => ({ time, state: 'available', booked: false }));
  }

  const windowStart = istDate(dateStr, AVAILABILITY.startHour, 0);
  const windowEnd = istDate(dateStr, AVAILABILITY.endHour, 0);

  const [busy, holds, overrides] = await Promise.all([
    getBusyIntervals(windowStart.toISOString(), windowEnd.toISOString()),
    getActiveHolds(),
    sessionId === 'clarity' ? getAvailabilityOverrides() : [],
  ]);
  const activeHolds = holds.filter((h) => h.status === 'paid' || !isHoldExpired(h));
  const earliestStart = Date.now() + MIN_NOTICE_MINUTES * 60 * 1000;

  return generateDaySlotsDetailed({ dateStr, sessionId, session, busy, activeHolds, overrides, earliestStart });
}

export async function computeSlotsRangeDetailed(sessionId, dateStrs) {
  const session = getSession(sessionId);
  if (dateStrs.length === 0) return [];

  if (session.fixedStart) {
    const perDay = await Promise.all(dateStrs.map((d) => computeAvailableSlots(sessionId, d)));
    return dateStrs.map((date, i) => ({ date, slots: perDay[i].map((time) => ({ time, state: 'available', booked: false })) }));
  }

  const overallStart = istDate(dateStrs[0], AVAILABILITY.startHour, 0);
  const overallEnd = istDate(dateStrs[dateStrs.length - 1], AVAILABILITY.endHour, 0);

  const [busy, holds, overrides] = await Promise.all([
    getBusyIntervals(overallStart.toISOString(), overallEnd.toISOString()),
    getActiveHolds(),
    sessionId === 'clarity' ? getAvailabilityOverrides() : [],
  ]);
  const activeHolds = holds.filter((h) => h.status === 'paid' || !isHoldExpired(h));
  const earliestStart = Date.now() + MIN_NOTICE_MINUTES * 60 * 1000;

  return dateStrs.map((dateStr) => ({
    date: dateStr,
    slots: generateDaySlotsDetailed({ dateStr, sessionId, session, busy, activeHolds, overrides, earliestStart }),
  }));
}
