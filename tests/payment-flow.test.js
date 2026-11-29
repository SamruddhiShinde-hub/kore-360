// Order-creation tests with the sheet and Razorpay mocked out.
// Run: npm test   (node --test --experimental-test-module-mocks)
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const rows = new Map();
const created = [];
const cancelled = [];
let linkStore = new Map();

mock.module('../api/_lib/sheet.js', {
  namedExports: {
    findBookingByHoldId: async (id) => (rows.has(id) ? { ...rows.get(id), _rowNumber: 2 } : null),
    updateBookingRow: async (_n, updates) => {
      for (const [id, r] of rows) if (r._live) rows.set(id, { ...r, ...updates });
    },
    appendHold: async () => {},
    getAllBookings: async () => [...rows.values()],
  },
});
mock.module('../api/_lib/razorpay.js', {
  namedExports: {
    getRazorpayClient: () => ({
      paymentLink: {
        create: async (opts) => { const l = { id: `plink_${created.length + 1}`, short_url: `https://rzp.io/x${created.length + 1}`, status: 'created', amount: opts.amount, ...opts }; created.push(l); linkStore.set(l.id, l); return l; },
        fetch: async (id) => linkStore.get(id),
        cancel: async (id) => { cancelled.push(id); linkStore.get(id).status = 'cancelled'; },
      },
    }),
  },
});

const { default: createPaymentLink } = await import('../api/create-payment-link.js');

function res() {
  return { code: 200, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; } };
}
function hold(extra = {}) {
  rows.clear();
  rows.set('h1', { _live: true, holdId: 'h1', sessionId: 'clarity', status: 'hold', userName: 'Test', userEmail: 't@example.com', createdAt: new Date().toISOString(), paymentLinkId: '', ...extra });
}

beforeEach(() => { created.length = 0; cancelled.length = 0; linkStore = new Map(); });

test('no code → regular ₹1,999 link (server never defaults a coupon)', async () => {
  hold();
  const r = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1', couponCode: '', expectedTotalPaise: 199900 } }, r);
  assert.equal(r.code, 200, JSON.stringify(r.body));
  assert.equal(created[0].amount, 199900);
  assert.equal(created[0].notes.couponCode, '');
});

test('manually applied XMAS500 → ₹999 link with an expiry', async () => {
  hold();
  const r = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1', couponCode: 'XMAS500', expectedTotalPaise: 99900 } }, r);
  assert.equal(r.code, 200, JSON.stringify(r.body));
  assert.equal(created[0].amount, 99900);
  const ttl = created[0].expire_by - Math.floor(Date.now() / 1000);
  assert.ok(ttl >= 15 * 60 && ttl <= 17 * 60, `expire_by ${ttl}s`);
  assert.equal(created[0].notes.couponCode, 'XMAS500');
});

test('ignores a client-supplied lower price: mismatch → price_changed, no link', async () => {
  hold();
  const r = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1', expectedTotalPaise: 100 } }, r);
  assert.equal(r.code, 409);
  assert.equal(r.body.code, 'price_changed');
  assert.equal(r.body.quote.totalPaise, 199900);
  assert.equal(created.length, 0);
});

test('duplicate submit reuses the same unpaid link', async () => {
  hold();
  const r1 = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1', couponCode: 'XMAS500', expectedTotalPaise: 99900 } }, r1);
  const r2 = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1', couponCode: 'XMAS500', expectedTotalPaise: 99900 } }, r2);
  assert.equal(created.length, 1);
  assert.equal(r2.body.url, r1.body.url);
  assert.equal(r2.body.reused, true);
});

test('a stale hold cannot get a new link (would outlive the slot block)', async () => {
  hold({ createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString() });
  const r = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1', expectedTotalPaise: 199900 } }, r);
  assert.equal(r.code, 409);
  assert.equal(r.body.code, 'hold_stale');
});

test('expired/released and paid holds are refused', async () => {
  hold({ status: 'expired' });
  const r = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1' } }, r);
  assert.equal(r.body.code, 'hold_expired');
  hold({ status: 'paid' });
  const r2 = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1' } }, r2);
  assert.equal(r2.body.code, 'already_paid');
});

test('e-book never gets the Christmas discount', async () => {
  hold({ sessionId: 'ebook' });
  const r = res();
  await createPaymentLink({ method: 'POST', body: { holdId: 'h1', couponCode: 'XMAS500', expectedTotalPaise: 9900 } }, r);
  assert.equal(r.code, 200, JSON.stringify(r.body));
  assert.equal(created[0].amount, 9900);
});
