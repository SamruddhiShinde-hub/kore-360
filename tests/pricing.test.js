import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quote, codeStatus, formatINR, activeCampaignOffer } from '../api/_lib/pricing.js';
import { getAmountPaise } from '../api/_lib/config.js';

const NOV29 = Date.parse('2026-11-29T12:00:00+05:30');
const DEC31_LAST = Date.parse('2026-12-31T23:59:59+05:30');
const JAN1 = Date.parse('2027-01-01T00:00:00+05:30');

test('no code means the regular price — nothing is ever applied by default', () => {
  for (const code of [undefined, '', '   ', null]) {
    const q = quote({ productId: 'clarity', code, now: NOV29 });
    assert.equal(q.totalPaise, 199900);
    assert.equal(q.appliedCode, null);
    assert.equal(q.discountPaise, 0);
  }
  assert.equal(getAmountPaise('clarity', undefined, NOV29), 199900);
});

test('XMAS500 typed manually: ₹1,999 → ₹999 (₹1,000 off, ~50%)', () => {
  const q = quote({ productId: 'clarity', code: ' xmas500 ', now: NOV29 });
  assert.equal(q.regularPaise, 199900);
  assert.equal(q.discountPaise, 100000);
  assert.equal(q.totalPaise, 99900);
  assert.equal(q.appliedCode, 'XMAS500');
  assert.equal(q.percentOff, 50);
});

test('campaign is advertised but not applied; ends at midnight IST on 31 Dec', () => {
  assert.equal(activeCampaignOffer('clarity', NOV29).code, 'XMAS500');
  assert.equal(quote({ productId: 'clarity', code: 'XMAS500', now: DEC31_LAST }).totalPaise, 99900);
  assert.equal(activeCampaignOffer('clarity', JAN1), null);
  const after = quote({ productId: 'clarity', code: 'XMAS500', now: JAN1 });
  assert.equal(after.totalPaise, 199900);
  assert.equal(after.typedStatus, 'expired');
  assert.equal(codeStatus('clarity', 'xmas500', JAN1), 'expired');
});

test('invalid / ineligible codes leave the regular price and say why', () => {
  const bad = quote({ productId: 'clarity', code: 'XMAS50', now: NOV29 });
  assert.equal(bad.totalPaise, 199900);
  assert.equal(bad.typedStatus, 'invalid');
  const e = quote({ productId: 'ebook', code: 'XMAS500', now: NOV29 });
  assert.equal(e.totalPaise, 9900);
  assert.equal(e.typedStatus, 'not_eligible');
});

test('partner code still works manually and outlives the campaign', () => {
  assert.equal(quote({ productId: 'clarity', code: 'KRISH500', now: NOV29 }).totalPaise, 99900);
  assert.equal(quote({ productId: 'clarity', code: 'KRISH500', now: JAN1 }).totalPaise, 99900);
});

test('server charge function matches the displayed quote', () => {
  for (const code of ['', 'XMAS500', 'nope', 'KRISH500', undefined]) {
    for (const now of [NOV29, JAN1]) {
      assert.equal(getAmountPaise('clarity', code, now), quote({ productId: 'clarity', code, now }).totalPaise);
    }
  }
});

test('formatINR', () => {
  assert.equal(formatINR(99900), '₹999');
  assert.equal(formatINR(199900), '₹1,999');
});
