import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quote, codeStatus, formatINR } from '../api/_lib/pricing.js';
import { getAmountPaise } from '../api/_lib/config.js';

const NOV30 = Date.parse('2026-11-30T12:00:00+05:30');
const DEC31_LAST = Date.parse('2026-12-31T23:59:59+05:30');
const JAN1 = Date.parse('2027-01-01T00:00:00+05:30');

test('no code: the regular ₹1,499 the site shows — nothing applied automatically', () => {
  for (const code of [undefined, '', '  ']) {
    const q = quote({ productId: 'clarity', code, now: NOV30 });
    assert.equal(q.totalPaise, 149900);
    assert.equal(q.appliedCode, null);
  }
});

test('XMAS500 typed at checkout: ₹500 off → ₹999, case/space-insensitive', () => {
  const q = quote({ productId: 'clarity', code: ' xmas500 ', now: NOV30 });
  assert.equal(q.totalPaise, 99900);
  assert.equal(q.appliedCode, 'XMAS500');
});

test('XMAS500 works through 31 Dec IST and stops at midnight', () => {
  assert.equal(quote({ productId: 'clarity', code: 'XMAS500', now: DEC31_LAST }).totalPaise, 99900);
  assert.equal(quote({ productId: 'clarity', code: 'XMAS500', now: JAN1 }).totalPaise, 149900);
  assert.equal(codeStatus('clarity', 'XMAS500', JAN1), 'expired');
});

test('KRISH500 still gives ₹999; codes never reach the e-book; invalid = regular', () => {
  assert.equal(quote({ productId: 'clarity', code: 'KRISH500', now: NOV30 }).totalPaise, 99900);
  assert.equal(quote({ productId: 'ebook', code: 'XMAS500', now: NOV30 }).totalPaise, 9900);
  assert.equal(quote({ productId: 'clarity', code: 'XMAS50', now: NOV30 }).totalPaise, 149900);
});

test('server charge function matches the quote', () => {
  for (const code of ['', 'XMAS500', 'nope', 'KRISH500']) {
    for (const now of [NOV30, JAN1]) assert.equal(getAmountPaise('clarity', code, now), quote({ productId: 'clarity', code, now }).totalPaise);
  }
});

test('formatINR', () => { assert.equal(formatINR(99900), '₹999'); assert.equal(formatINR(149900), '₹1,499'); });
