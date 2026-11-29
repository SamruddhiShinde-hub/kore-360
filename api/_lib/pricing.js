// ============================================================
//  Pricing — the single source of truth for what a product costs.
//
//  Pure module (no Node or browser APIs) so the server (create-payment-link,
//  quote, webhook checks) and the client (display) run the exact same code.
//  The server's answer is authoritative: the client only uses this module to
//  render a provisional number while it waits for /api/quote to confirm.
//
//  Amounts are integer paise (Razorpay's unit). Format for display only.
// ============================================================

export const CURRENCY = 'INR';

// Regular prices — what a buyer pays with no offer applied.
export const PRODUCTS = {
  // Owner confirmed 29 Nov 2026: ₹1,999 is the Clarity Call's real price
  // (charged with no offer, and again from 1 Jan 2027).
  clarity: { name: 'Clarity Call', regularPaise: 199900 },
  ebook: { name: 'Behind the Field (E-book)', regularPaise: 9900 },
  webinar: { name: 'Live Webinar', regularPaise: 49900 },
};

// Offer codes. Owner decision (revamp brief, 29 Nov 2026): redemption is
// MANUAL everywhere. No code is ever applied by default — not by links, URL
// parameters, calendar doors, session state or server order defaults. A
// code only reduces the price when the buyer types/pastes it and presses
// Apply, and create-payment-link receives it explicitly. One code per
// order, never combined. `campaign: true` only means "advertise this code".
//
// XMAS500: ₹1,000 off (₹1,999 → ₹999) when entered at checkout. Went live 29 Nov 2026, runs
// through the end of 31 Dec 2026 IST (endsAt is the exclusive boundary).
// The code name predates the 50% framing; it's kept because it's already
// advertised. Advent doors (1–24 Dec) are a separate
// clock — see src/components/Xmas.jsx — and don't affect the price.
export const OFFERS = [
  {
    code: 'XMAS500',
    productId: 'clarity',
    // ₹1,000 off → exactly ₹999 (50% of ₹1,999 would be ₹999.50); shown
    // as "flat 50% off".
    discountPaise: 100000,
    startsAt: null,
    endsAt: '2027-01-01T00:00:00+05:30',
    campaign: true,
    label: 'Christmas offer',
  },
  {
    code: 'KRISH500',
    productId: 'clarity',
    // Keeps partner-code buyers at the same ₹999 they paid before the
    // regular price moved to ₹1,999 (owner to confirm).
    discountPaise: 100000,
    startsAt: null,
    endsAt: null,
    campaign: false,
    label: 'Partner code',
  },
];

export function normaliseCode(code) {
  return typeof code === 'string' ? code.trim().toUpperCase().slice(0, 32) : '';
}

function isLive(offer, now) {
  if (offer.startsAt && now < Date.parse(offer.startsAt)) return false;
  if (offer.endsAt && now >= Date.parse(offer.endsAt)) return false;
  return true;
}

// The advertised campaign offer currently running for a product, or null.
// For display only ("₹999 with XMAS500") — it is never applied by itself.
export function activeCampaignOffer(productId, now = Date.now()) {
  return OFFERS.find((o) => o.campaign && o.productId === productId && isLive(o, now)) || null;
}

// Status of a code the buyer typed, independent of any auto-applied offer.
//   'none' | 'valid' | 'invalid' | 'expired' | 'not_started' | 'not_eligible'
export function codeStatus(productId, code, now = Date.now()) {
  const c = normaliseCode(code);
  if (!c) return 'none';
  const offer = OFFERS.find((o) => o.code === c);
  if (!offer) return 'invalid';
  if (offer.productId !== productId) return 'not_eligible';
  if (offer.startsAt && now < Date.parse(offer.startsAt)) return 'not_started';
  if (offer.endsAt && now >= Date.parse(offer.endsAt)) return 'expired';
  return 'valid';
}

// The quote every surface displays and the server charges. Only a valid,
// explicitly supplied code changes the total. No code (or an invalid,
// expired or ineligible one) means the regular price.
export function quote({ productId, code, now = Date.now() }) {
  const product = PRODUCTS[productId];
  if (!product) throw new Error(`Unknown product: ${productId}`);

  const typedStatus = codeStatus(productId, code, now);
  const offer = typedStatus === 'valid' ? OFFERS.find((o) => o.code === normaliseCode(code)) : null;

  const discountPaise = offer ? Math.min(offer.discountPaise, product.regularPaise) : 0;
  return {
    productId,
    currency: CURRENCY,
    regularPaise: product.regularPaise,
    discountPaise,
    totalPaise: product.regularPaise - discountPaise,
    appliedCode: offer ? offer.code : null,
    typedCode: normaliseCode(code) || null,
    typedStatus,
    percentOff: offer ? Math.round((discountPaise / product.regularPaise) * 100) : 0,
    offerEndsAt: offer?.endsAt || null,
    offerLabel: offer?.label || null,
  };
}

export function formatINR(paise) {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString('en-IN', { maximumFractionDigits: rupees % 1 ? 2 : 0 })}`;
}
