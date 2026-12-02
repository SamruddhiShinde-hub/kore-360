// Clarity Call availability: limited, deterministic, three honest states,
// enforced on the backend. Calendar and sheet are mocked.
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

const { clarityDayPlan, computeAvailableSlots, computeSlotsRangeDetailed } = await import('../api/_lib/slots.js');
const { offeredClarityHours, CLARITY_FIXED_HOURS, CLARITY_PERIODS } = await import('../api/_lib/config.js');

const DATE = '2030-03-14';
const at = (h, m = 0) => new Date(`${DATE}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+05:30`).toISOString();
const plus30 = (iso) => new Date(new Date(iso).getTime() + 30 * 60000).toISOString();
const plan = (extra = {}) => clarityDayPlan({ dateStr: DATE, busy: [], activeHolds: [], overrides: [], earliestStart: 0, durationMs: 30 * 60000, ...extra });
const hourOf = (iso) => Number(new Date(iso).toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
const states = (slots) => Object.fromEntries(slots.map((s) => [hourOf(s.time), s.state]));

beforeEach(() => { busy = []; holds = []; overrides = []; });

test('offers at most three times a day, one per period, the same on every call', () => {
  const a = offeredClarityHours(DATE);
  assert.deepEqual(a, offeredClarityHours(DATE));
  assert.ok(a.length <= 3);
  CLARITY_PERIODS.forEach((period) => assert.equal(a.filter((h) => period.includes(h)).length, 1));
});

test('offered times vary across dates', () => {
  const seen = new Set();
  for (let d = 1; d <= 28; d++) seen.add(offeredClarityHours(`2030-03-${String(d).padStart(2, '0')}`).join(','));
  assert.ok(seen.size > 1);
});

test('pool times that are not offered are "unavailable", never "booked"', () => {
  const s = states(plan());
  const offered = offeredClarityHours(DATE);
  CLARITY_FIXED_HOURS.forEach((h) => assert.equal(s[h], offered.includes(h) ? 'available' : 'unavailable'));
  assert.ok(!Object.values(s).includes('booked'));
});

test('only a paid booking shows as booked; an in-progress hold or Calendar busy time is unavailable', () => {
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
  // three paid bookings on the day (e.g. two made before an owner closed times)
  const activeHolds = [...notOffered.slice(0, 2), offered[0]].map((h) => ({ slotStart: at(h), slotEnd: plus30(at(h)), status: 'paid' }));
  const s = states(plan({ activeHolds }));
  offered.slice(1).forEach((h) => assert.equal(s[h], 'unavailable'));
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
  assert.ok(Object.values(s).every((v) => v === 'unavailable'));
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
  const [day] = await computeSlotsRangeDetailed('clarity', [DATE]);
  const got = new Set(day.slots.map((x) => x.state));
  assert.ok(got.has('available') && got.has('booked') && got.has('unavailable'));
});
