import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quote, codeStatus, formatINR } from '../api/_lib/pricing.js';
import { getAmountPaise } from '../api/_lib/config.js';

const NOV29 = Date.parse('2026-11-29T12:00:00+05:30');
const DEC31_LAST = Date.parse('2026-12-31T23:59:59+05:30');
const JAN1 = Date.parse('2027-01-01T00:00:00+05:30');

test('XMAS500 = flat 50% off the ₹1,999 Clarity Call while live', () => {
  const q = quote({ productId: 'clarity', now: NOV29 });
  assert.equal(q.regularPaise, 199900);
  assert.equal(q.discountPaise, 100000);
  assert.equal(q.totalPaise, 99900);
  assert.equal(q.percentOff, 50);
  assert.equal(q.appliedCode, 'XMAS500');
  assert.equal(q.autoApplied, true);
});

test('XMAS500 is still live at 23:59:59 IST on 31 Dec and gone at midnight', () => {
  assert.equal(quote({ productId: 'clarity', now: DEC31_LAST }).totalPaise, 99900);
  const after = quote({ productId: 'clarity', now: JAN1 });
  assert.equal(after.totalPaise, 199900);
  assert.equal(after.appliedCode, null);
  assert.equal(codeStatus('clarity', 'xmas500', JAN1), 'expired');
});

test('codes never stack and never reach other products', () => {
  assert.equal(quote({ productId: 'clarity', code: 'KRISH500', now: NOV29 }).totalPaise, 99900);
  const e = quote({ productId: 'ebook', code: 'XMAS500', now: NOV29 });
  assert.equal(e.totalPaise, 9900);
  assert.equal(e.typedStatus, 'not_eligible');
});

test('an invalid typed code keeps the public offer and reports why', () => {
  const q = quote({ productId: 'clarity', code: 'XMAS50', now: NOV29 });
  assert.equal(q.totalPaise, 99900);
  assert.equal(q.typedStatus, 'invalid');
  assert.equal(q.appliedCode, 'XMAS500');
});

test('a typed valid code wins over the auto offer; partner code survives campaign end', () => {
  const q = quote({ productId: 'clarity', code: ' krish500 ', now: NOV29 });
  assert.equal(q.appliedCode, 'KRISH500');
  assert.equal(q.autoApplied, false);
  assert.equal(quote({ productId: 'clarity', code: 'KRISH500', now: JAN1 }).totalPaise, 99900);
});

test('server charge function matches the displayed quote', () => {
  for (const code of ['', 'XMAS500', 'nope', 'KRISH500']) {
    for (const now of [NOV29, JAN1]) {
      assert.equal(getAmountPaise('clarity', code, now), quote({ productId: 'clarity', code, now }).totalPaise);
    }
  }
});

test('formatINR', () => {
  assert.equal(formatINR(99900), '₹999');
  assert.equal(formatINR(199900), '₹1,999');
});
