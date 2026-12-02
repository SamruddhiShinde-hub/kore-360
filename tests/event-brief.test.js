// Event brief (homepage capability drawer) → /api/submit-league-enquiry
// with form: 'brief'. Sheet and Gmail are mocked: no real lead is written.
// Run: npm test   (node --test --experimental-test-module-mocks)
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const rows = [];
const emails = [];
let sheetFails = false;
let mailFails = false;

mock.module('../api/_lib/sheet.js', {
  namedExports: {
    appendEventLead: async (lead) => { if (sheetFails) throw new Error('sheet down'); rows.push(lead); },
    appendLeagueLead: async (lead) => { rows.push(lead); },
  },
});
mock.module('../api/_lib/gmail.js', {
  namedExports: {
    sendNotifyEmail: async (m) => { if (mailFails) throw new Error('mail down'); emails.push(m); },
  },
});
mock.module('../api/_lib/config.js', { namedExports: { LEAGUE_NOTIFY_EMAIL: 'notify@example.test' } });

const { default: handler } = await import('../api/submit-league-enquiry.js');

let ipCounter = 0;
function call(body) {
  return new Promise((resolve) => {
    const res = {
      code: 200,
      status(c) { this.code = c; return this; },
      json(b) { resolve({ code: this.code, body: b }); },
    };
    // A fresh IP per call keeps the per-IP rate limit out of the way.
    handler({ method: 'POST', body, headers: { 'x-forwarded-for': `10.0.0.${++ipCounter}` }, socket: {} }, res);
  });
}

const valid = (over = {}) => ({
  form: 'brief',
  fullName: 'Test Visitor',
  email: `visitor${Math.random().toString(36).slice(2, 7)}@example.test`,
  phone: '+91 98765 43210',
  eventType: 'Sports League / Tournament',
  message: 'A six-team corporate cricket league in Pune next spring.',
  capabilityId: 'production-broadcast',
  capabilityName: 'Production & Broadcast',
  sourceRoute: '/?capability=production-broadcast',
  sourceCard: '04',
  sourceCta: 'drawer_enquire',
  pageUrl: 'https://www.kore360.in/',
  ...over,
});

beforeEach(() => { rows.length = 0; emails.length = 0; sheetFails = false; mailFails = false; });

test('valid brief → one sheet row + one notification, capability and source recorded', async () => {
  const r = await call(valid({ eventDate: 'March 2027 (tentative)', organization: 'Acme' }));
  assert.equal(r.code, 200);
  assert.equal(r.body.success, true);
  assert.equal(rows.length, 1);
  assert.equal(emails.length, 1);
  const row = rows[0];
  assert.equal(row.leadType, 'Event Brief');
  assert.equal(row.services, 'Production & Broadcast [production-broadcast]');
  assert.equal(row.timeline, 'March 2027 (tentative)');
  assert.match(row.pageUrl, /card=04/);
  assert.match(row.pageUrl, /cta=drawer_enquire/);
  assert.match(emails[0].subject, /New event brief: Acme \(Production & Broadcast/);
});

test('required fields are enforced server-side; budget is optional', async () => {
  const r = await call(valid({ fullName: '', email: 'nope', phone: '12', eventType: 'Wedding', message: '' }));
  assert.equal(r.code, 400);
  assert.deepEqual(Object.keys(r.body.fields).sort(), ['email', 'eventType', 'fullName', 'message', 'phone']);
  assert.equal(rows.length, 0);
});

test('identical re-submit within the window is acknowledged without a second lead', async () => {
  const body = valid();
  assert.equal((await call(body)).code, 200);
  const again = await call(body);
  assert.equal(again.code, 200);
  assert.equal(again.body.duplicate, true);
  assert.equal(rows.length, 1);
});

test('honeypot filled → fake success, nothing stored', async () => {
  const r = await call(valid({ website: 'http://spam' }));
  assert.equal(r.body.success, true);
  assert.equal(rows.length, 0);
  assert.equal(emails.length, 0);
});

test('both destinations down → 502 (no false success), and a retry is not swallowed as duplicate', async () => {
  sheetFails = true; mailFails = true;
  const body = valid();
  const r = await call(body);
  assert.equal(r.code, 502);
  sheetFails = false; mailFails = false;
  const retry = await call(body);
  assert.equal(retry.code, 200);
  assert.notEqual(retry.body.duplicate, true);
  assert.equal(rows.length, 1);
});

test('one destination down still counts as delivered', async () => {
  sheetFails = true;
  const r = await call(valid());
  assert.equal(r.code, 200);
  assert.equal(emails.length, 1);
});

test('existing homepage/events enquiry (form: event) still validates as before', async () => {
  const r = await call({ form: 'event', fullName: 'A', email: 'a@b.co', phone: '+91 98765 43210', eventType: 'Corporate event', services: ['Event Production'] });
  assert.equal(r.code, 200);
  assert.equal(rows[0].leadType, 'Event Enquiry');
});
