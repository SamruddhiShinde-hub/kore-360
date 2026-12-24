import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.EBOOK_TOKEN_SECRET = 'test-secret';
const { quote } = await import('../api/_lib/pricing.js');
const { issueOffer, claimOffer, isValidClaim } = await import('../api/_lib/flashOffer.js');

const T0 = Date.parse('2026-12-10T12:00:00+05:30');

test('FLASH99 typed without a server claim is just the regular price', () => {
  const q = quote({ productId: 'ebook', code: 'FLASH99' });
  assert.equal(q.totalPaise, 19900);
  assert.equal(q.typedStatus, 'invalid');
});

test('FLASH99 with a verified claim is ₹99, and only for the e-book', () => {
  assert.equal(quote({ productId: 'ebook', code: 'FLASH99', claimVerified: true }).totalPaise, 9900);
  assert.equal(quote({ productId: 'clarity', code: 'FLASH99', claimVerified: true }).discountPaise, 0);
});

test('claim inside the minute works; after the minute (plus 2 s grace) it is refused', () => {
  const { offerToken } = issueOffer(T0);
  assert.ok(claimOffer(offerToken, T0 + 59_000).claimToken);
  assert.ok(claimOffer(offerToken, T0 + 61_500).claimToken); // in-flight click
  assert.equal(claimOffer(offerToken, T0 + 62_001).error, 'expired');
  assert.equal(claimOffer(offerToken, T0 + 3_600_000).error, 'expired');
});

test('tampered or swapped tokens are rejected', () => {
  const { offerToken } = issueOffer(T0);
  const [p, sig] = offerToken.split('.');
  const body = JSON.parse(Buffer.from(p, 'base64url').toString());
  const longer = Buffer.from(JSON.stringify({ ...body, exp: body.exp + 3_600_000 })).toString('base64url');
  assert.equal(claimOffer(`${longer}.${sig}`, T0 + 120_000).error, 'invalid');
  assert.equal(claimOffer('garbage', T0).error, 'invalid');
  // An offer token is not a claim token.
  assert.equal(isValidClaim(offerToken, 'ebook', T0), false);
});

test('claiming adds no time: checkout must start within the same minute', () => {
  const { offerToken } = issueOffer(T0);
  const { claimToken, expiresAt } = claimOffer(offerToken, T0 + 55_000);
  assert.equal(expiresAt, T0 + 60_000);
  assert.equal(isValidClaim(claimToken, 'ebook', T0 + 59_000), true);
  assert.equal(isValidClaim(claimToken, 'ebook', T0 + 69_000), true); // Pay clicked at 0:01, order still being created
  assert.equal(isValidClaim(claimToken, 'ebook', T0 + 70_001), false);
  assert.equal(isValidClaim('nope', 'ebook', T0), false);
  // An e-book claim never unlocks the Clarity Call offer.
  assert.equal(isValidClaim(claimToken, 'clarity', T0 + 59_000), false);
});
