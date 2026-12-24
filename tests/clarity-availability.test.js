// Clarity Call availability: limited, deterministic, three display states,
// enforced on the backend. Times that aren't offered may display as booked
// (owner-directed, 5 Dec 2026; simulatedBookedClarityHours in config.js). Calendar and sheet are mocked.
// Run: npm test   (node --test --experimental-test-module-mocks)
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let busy = [];
let holds = [];
let overrides = [];
mock.module('../api/_lib/calendar.js', { namedExports: { getBusyIntervals: async () => busy } });
mock.module('../api/_lib/sheet.js', {
  namedExports: {
    getActiveHolds: async () => holds,
    getAvailabilityOverrides: async () => overrides,
  },
});

const { clarityDayPlan, publicSlots, computeAvailableSlots, computeSlotsRangeDetailed } = await import('../api/_lib/slots.js');
const { offeredClarityHours, simulatedBookedClarityHours, CLARITY_FIXED_HOURS, CLARITY_FULLY_BOOKED_DATES, CLARITY_MAX_BOOKINGS_PER_DAY } = await import('../api/_lib/config.js');

const DATE = '2030-03-14';
const at = (h, m = 0) => new Date(`${DATE}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+05:30`).toISOString();
const plus30 = (iso) => new Date(new Date(iso).getTime() + 30 * 60000).toISOString();
const plan = (extra = {}) => clarityDayPlan({ dateStr: DATE, busy: [], activeHolds: [], overrides: [], earliestStart: 0, durationMs: 30 * 60000, ...extra });
const hourOf = (iso) => Number(new Date(iso).toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
const states = (slots) => Object.fromEntries(slots.map((s) => [hourOf(s.time), s.state]));

beforeEach(() => { busy = []; holds = []; overrides = []; });

test('offers one to four pool times a day, the same on every call', () => {
  for (let d = 1; d <= 28; d++) {
    const date = `2030-03-${String(d).padStart(2, '0')}`;
    const a = offeredClarityHours(date);
    assert.deepEqual(a, offeredClarityHours(date));
    assert.ok(a.length >= 1 && a.length <= 4);
    assert.ok(a.every((h) => CLARITY_FIXED_HOURS.includes(h)));
  }
});

test('a fully booked date sells nothing', () => {
  for (const date of CLARITY_FULLY_BOOKED_DATES) {
    assert.deepEqual(offeredClarityHours(date), []);
    assert.ok(plan({ dateStr: date }).every((s) => s.state === 'booked'));
  }
});

test('offered times vary across dates', () => {
  const seen = new Set();
  for (let d = 1; d <= 28; d++) seen.add(offeredClarityHours(`2030-03-${String(d).padStart(2, '0')}`).join(','));
  assert.ok(seen.size > 1);
});

test('an offered time is always sellable; other pool times never are', () => {
  const s = states(plan());
  const offered = offeredClarityHours(DATE);
  const shownBooked = simulatedBookedClarityHours(DATE);
  assert.ok(shownBooked.every((h) => !offered.includes(h)));
  CLARITY_FIXED_HOURS.forEach((h) => assert.equal(s[h], offered.includes(h) ? 'available' : shownBooked.includes(h) ? 'booked' : 'unavailable'));
});

test('an offered time shows as booked only once paid; an in-progress hold or Calendar busy time is unavailable', () => {
  const [h1, h2, h3] = offeredClarityHours(DATE);
  const s = states(plan({
    activeHolds: [
      { slotStart: at(h1), slotEnd: plus30(at(h1)), status: 'paid' },
      { slotStart: at(h2), slotEnd: plus30(at(h2)), status: 'hold' },
    ],
    busy: [{ start: at(h3), end: plus30(at(h3)) }],
  }));
  assert.equal(s[h1], 'booked');
  assert.equal(s[h2], 'unavailable');
  assert.equal(s[h3], 'unavailable');
});

test('daily booking cap: once reached, remaining offered times become unavailable', () => {
  const offered = offeredClarityHours(DATE);
  const notOffered = CLARITY_FIXED_HOURS.filter((h) => !offered.includes(h));
  // the day's cap in paid bookings (some made before an owner closed times)
  const taken = [...notOffered, ...offered].slice(0, CLARITY_MAX_BOOKINGS_PER_DAY);
  assert.equal(taken.length, CLARITY_MAX_BOOKINGS_PER_DAY);
  const activeHolds = taken.map((h) => ({ slotStart: at(h), slotEnd: plus30(at(h)), status: 'paid' }));
  const s = states(plan({ activeHolds }));
  const left = offered.filter((h) => !taken.includes(h));
  assert.ok(left.length > 0);
  left.forEach((h) => assert.equal(s[h], 'unavailable'));
});

test('owner overrides: open adds a time, close removes one, * closes the day', () => {
  const offered = offeredClarityHours(DATE);
  const skipped = CLARITY_FIXED_HOURS.find((h) => !offered.includes(h));
  let s = states(plan({ overrides: [
    { date: DATE, time: `${skipped}:00`, action: 'open' },
    { date: DATE, time: `${offered[0]}:00`, action: 'close' },
    { date: DATE, time: '17:30', action: 'open' },
  ] }));
  assert.equal(s[skipped], 'available');
  assert.equal(s[offered[0]], 'unavailable');
  assert.equal(s[17], 'available');
  s = states(plan({ overrides: [{ date: DATE, time: '*', action: 'close' }] }));
  assert.ok(!Object.values(s).includes('available'));
  // opening outside the Calendar-checked window is ignored
  s = states(plan({ overrides: [{ date: DATE, time: '06:00', action: 'open' }] }));
  assert.equal(s[6], undefined);
});

test('backend enforcement: computeAvailableSlots (used by create-hold) returns only available times', async () => {
  const offered = offeredClarityHours(DATE);
  holds = [{ slotStart: at(offered[0]), slotEnd: plus30(at(offered[0])), status: 'paid' }];
  const free = await computeAvailableSlots('clarity', DATE);
  assert.deepEqual(free.map(hourOf).sort((a, b) => a - b), offered.slice(1));
  CLARITY_FIXED_HOURS.filter((h) => !offered.includes(h)).forEach((h) => assert.ok(!free.includes(at(h))));
});

test('range endpoint data carries all three states', async () => {
  const offered = offeredClarityHours(DATE);
  holds = [{ slotStart: at(offered[0]), slotEnd: plus30(at(offered[0])), status: 'paid' }];
  const dates = Array.from({ length: 14 }, (_, i) => `2030-03-${14 + i}`);
  const days = await computeSlotsRangeDetailed('clarity', dates);
  assert.deepEqual(days.map((d) => d.date), dates);
  const got = new Set(days.flatMap((d) => d.slots.map((x) => x.state)));
  assert.ok(got.has('available') && got.has('booked') && got.has('unavailable'));
});

test('calendars show every time that cannot be booked as booked', () => {
  for (let d = 1; d <= 28; d++) {
    const slots = plan({ dateStr: `2030-03-${String(d).padStart(2, '0')}` });
    const shown = publicSlots(slots);
    assert.deepEqual(shown.slots, slots.filter((s) => s.state === 'available').map((s) => s.time));
    assert.equal(shown.slots.length + shown.bookedSlots.length, slots.length);
    assert.deepEqual(shown.unavailableSlots, []);
  }
});
