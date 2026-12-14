import crypto from 'crypto';
import { FLASH_OFFERS } from './pricing.js';

// E-book "stay a minute" offer. All timing is decided by the server's clock
// and sealed in HMAC-signed tokens, so nothing the browser does (changing the
// device clock, pausing JS, editing the countdown, replaying requests) can
// stretch the window:
//
//   1. POST ?action=flash-offer  → offer token, expires claimSeconds from now
//   2. POST ?action=flash-claim  → only if the offer token is still unexpired
//                                   (+ a small network grace): claim token,
//                                   ending at the SAME deadline (claiming
//                                   never buys extra time)
//   3. create-payment-link       → charges ₹99 only with a valid claim token
//
// Signed with EBOOK_TOKEN_SECRET, domain-separated from the ebook reading
// links so one kind of token can never be passed off as the other.

const DOMAIN = 'kore360-flash-offer-v1';

function sign(payloadB64) {
  const secret = process.env.EBOOK_TOKEN_SECRET;
  if (!secret) throw new Error('EBOOK_TOKEN_SECRET is not configured');
  return crypto.createHmac('sha256', secret).update(`${DOMAIN}.${payloadB64}`).digest('base64url');
}

function seal(payload) {
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${payloadB64}.${sign(payloadB64)}`;
}

function open(token, type) {
  if (!token || typeof token !== 'string' || token.length > 600) return null;
  const [payloadB64, sig, extra] = token.split('.');
  if (!payloadB64 || !sig || extra !== undefined) return null;
  const expected = Buffer.from(sign(payloadB64));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
  try {
    const p = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!p || p.t !== type || !Number.isFinite(p.exp)) return null;
    // Tokens issued before offers were per-product are e-book tokens.
    return { ...p, p: p.p || 'ebook' };
  } catch {
    return null;
  }
}

// Short code shown in the popup, unique per offer (cosmetic: the signed token
// is what actually unlocks the price, so typing it anywhere does nothing).
function displayCode(nonce, productId) {
  return `${FLASH_OFFERS[productId].codePrefix}-${nonce.slice(0, 4).toUpperCase()}`;
}

function productOf(productId) {
  return FLASH_OFFERS[productId] ? productId : 'ebook';
}

export function issueOffer(now = Date.now(), productId = 'ebook') {
  const p = productOf(productId);
  const n = crypto.randomBytes(6).toString('hex');
  const exp = now + FLASH_OFFERS[p].claimSeconds * 1000;
  return { offerToken: seal({ t: 'offer', p, n, iat: now, exp }), code: displayCode(n, p), expiresAt: exp, serverTime: now };
}

// { claimToken, expiresAt, code } or { error: 'invalid' | 'expired' }.
export function claimOffer(offerToken, now = Date.now()) {
  const offer = open(offerToken, 'offer');
  if (!offer) return { error: 'invalid' };
  const cfg = FLASH_OFFERS[offer.p];
  if (!cfg) return { error: 'invalid' };
  if (now > offer.exp + cfg.networkGraceSeconds * 1000) return { error: 'expired' };
  // E-book: claiming never buys extra time. Clarity: a fixed window to pick
  // a time and pay, starting from the claim.
  const exp = cfg.payWithinSeconds ? now + cfg.payWithinSeconds * 1000 : offer.exp;
  return { claimToken: seal({ t: 'claim', p: offer.p, n: offer.n, exp }), expiresAt: exp, code: displayCode(offer.n, offer.p) };
}

// A claim only unlocks the offer for the product it was issued for.
export function isValidClaim(claimToken, productId, now = Date.now()) {
  const claim = open(claimToken, 'claim');
  const cfg = claim && FLASH_OFFERS[claim.p];
  return Boolean(cfg && claim.p === productId && now <= claim.exp + cfg.checkoutGraceSeconds * 1000);
}

// POST /api/checkout?action=flash-offer | flash-claim
export default function flashOfferHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.query.action === 'flash-offer') return res.status(200).json(issueOffer(Date.now(), req.query.product || req.body?.product));
    const result = claimOffer(req.body?.offerToken);
    if (result.error === 'expired') return res.status(410).json({ code: 'expired', error: 'Sorry, this offer has expired.' });
    if (result.error) return res.status(400).json({ code: 'invalid', error: 'This offer is not valid.' });
    return res.status(200).json({ ...result, serverTime: Date.now() });
  } catch (err) {
    console.error('flash-offer error', err);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
