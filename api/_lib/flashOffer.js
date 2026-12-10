import crypto from 'crypto';
import { FLASH_OFFER } from './pricing.js';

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
    return p && p.t === type && Number.isFinite(p.exp) ? p : null;
  } catch {
    return null;
  }
}

// Short code shown in the popup, unique per offer (cosmetic: the signed token
// is what actually unlocks the price, so typing it anywhere does nothing).
function displayCode(nonce) {
  return `KORE99-${nonce.slice(0, 4).toUpperCase()}`;
}

export function issueOffer(now = Date.now()) {
  const n = crypto.randomBytes(6).toString('hex');
  const exp = now + FLASH_OFFER.claimSeconds * 1000;
  return { offerToken: seal({ t: 'offer', n, iat: now, exp }), code: displayCode(n), expiresAt: exp, serverTime: now };
}

// { claimToken, expiresAt, code } or { error: 'invalid' | 'expired' }.
export function claimOffer(offerToken, now = Date.now()) {
  const offer = open(offerToken, 'offer');
  if (!offer) return { error: 'invalid' };
  if (now > offer.exp + FLASH_OFFER.networkGraceSeconds * 1000) return { error: 'expired' };
  const exp = offer.exp;
  return { claimToken: seal({ t: 'claim', n: offer.n, exp }), expiresAt: exp, code: displayCode(offer.n) };
}

export function isValidClaim(claimToken, now = Date.now()) {
  const claim = open(claimToken, 'claim');
  return Boolean(claim && now <= claim.exp + FLASH_OFFER.checkoutGraceSeconds * 1000);
}

// POST /api/checkout?action=flash-offer | flash-claim
export default function flashOfferHandler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.query.action === 'flash-offer') return res.status(200).json(issueOffer());
    const result = claimOffer(req.body?.offerToken);
    if (result.error === 'expired') return res.status(410).json({ code: 'expired', error: 'Sorry, this offer has expired.' });
    if (result.error) return res.status(400).json({ code: 'invalid', error: 'This offer is not valid.' });
    return res.status(200).json({ ...result, serverTime: Date.now() });
  } catch (err) {
    console.error('flash-offer error', err);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
