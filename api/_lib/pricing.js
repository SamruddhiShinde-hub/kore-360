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
  // ₹1,499 = what the site's Clarity Call UI shows (₹1,999 struck through).
  clarity: { name: 'Clarity Call', regularPaise: 149900 },
  ebook: { name: 'Behind the Field (E-book)', regularPaise: 19900 },
  webinar: { name: 'Live Webinar', regularPaise: 49900 },
};

// Offer codes. Stacking rule (unchanged from before this module existed):
// one code per order, never combined. `public` offers are applied
// automatically to every eligible visitor while they're live; non-public
// codes only apply when typed.
//
// XMAS50: ₹500 off the ₹1,499 Clarity Call (→ ₹999), typed at checkout. Went live 29 Nov 2026, runs
// through the end of 31 Dec 2026 IST (endsAt is the exclusive boundary).
// The code name predates the 50% framing; it's kept because it's already
// advertised. Advent doors (1–24 Dec) are a separate
// clock — see src/components/Xmas.jsx — and don't affect the price.
export const OFFERS = [
  {
    code: 'XMAS50',
    productId: 'clarity',
    // ₹1,000 off → exactly ₹999 (50% of ₹1,999 would be ₹999.50); shown
    // as "flat 50% off".
    discountPaise: 50000,
    startsAt: null,
    endsAt: '2027-01-01T00:00:00+05:30',
    // Not auto-applied: the buyer applies it at checkout (typed, or via the
    // tap-to-apply offer card in the booking modal).
    public: false,
    label: 'Christmas offer',
    // Buyers who pay with this code also get the e-book free by email
    // (sent by the Razorpay webhook; promised on the confirmation page).
    bonusEbook: true,
  },
  {
    // E-book "stay a minute" offer: ₹199 → ₹99. Never works as a typed code —
    // only with a server-signed claim (see api/_lib/flashOffer.js), which is
    // issued only if the buyer clicks Claim within FLASH_OFFER.claimSeconds
    // of the popup appearing.
    code: 'FLASH99',
    productId: 'ebook',
    discountPaise: 10000,
    startsAt: null,
    endsAt: null,
    public: false,
    requiresClaim: true,
    label: 'Special 1-minute offer',
  },
  {
    // Clarity Call "stay a moment" offer: ₹1,499 → ₹999. Like FLASH99, only
    // works with a server-signed claim from the Clarity Call page popup
    // (claim within 1 minute, then pay within CLARITY_FLASH_OFFER.payWithinSeconds).
    code: 'CLARITY500',
    productId: 'clarity',
    discountPaise: 50000,
    startsAt: null,
    endsAt: null,
    public: false,
    requiresClaim: true,
    label: 'Special offer',
  },
  {
    code: 'KRISH500',
    productId: 'clarity',
    // Keeps partner-code buyers at the same ₹999 they paid before the
    // regular price moved to ₹1,999 (owner to confirm).
    discountPaise: 50000,
    startsAt: null,
    endsAt: null,
    public: false,
    label: 'Partner code',
  },
];

// Timing for the e-book flash offer (FLASH99 above).
export const FLASH_OFFER = {
  code: 'FLASH99',
  productId: 'ebook',
  showAfterSeconds: 14, // visible time before the popup; with loading it opens within 15 s
  claimSeconds: 60, // the whole offer: claim, fill details and go to payment
  networkGraceSeconds: 2, // transit allowance for a click made at 0:01
  checkoutGraceSeconds: 10, // server time to create the order for a Pay click made at 0:01
};

// Timing for the Clarity Call popup offer (CLARITY500 above). Booking needs a
// time slot and details, so after a claim made inside the 1-minute window the
// buyer gets payWithinSeconds to reach payment.
export const CLARITY_FLASH_OFFER = {
  code: 'CLARITY500',
  productId: 'clarity',
  codePrefix: 'KORE500',
  showAfterSeconds: 8, // visible time; with page load it opens within 10 s
  claimSeconds: 60,
  payWithinSeconds: 600,
  networkGraceSeconds: 2,
  checkoutGraceSeconds: 10,
};

// Flash offers by product.
export const FLASH_OFFERS = {
  ebook: { ...FLASH_OFFER, codePrefix: 'KORE99' },
  clarity: CLARITY_FLASH_OFFER,
};

// True for codes that only ever price in with a signed claim.
export function requiresClaim(code) {
  const c = normaliseCode(code);
  return Boolean(c && OFFERS.find((o) => o.code === c)?.requiresClaim);
}

// True when an order paid with this (applied) code earns the free e-book.
export function grantsBonusEbook(code) {
  const c = normaliseCode(code);
  return Boolean(c && OFFERS.find((o) => o.code === c)?.bonusEbook);
}

export function normaliseCode(code) {
  return typeof code === 'string' ? code.trim().toUpperCase().slice(0, 32) : '';
}

function isLive(offer, now) {
  if (offer.startsAt && now < Date.parse(offer.startsAt)) return false;
  if (offer.endsAt && now >= Date.parse(offer.endsAt)) return false;
  return true;
}

// The public offer currently running for a product, or null.
export function activePublicOffer(productId, now = Date.now()) {
  return OFFERS.find((o) => o.public && o.productId === productId && isLive(o, now)) || null;
}

// Status of a code the buyer typed, independent of any auto-applied offer.
//   'none' | 'valid' | 'invalid' | 'expired' | 'not_started' | 'not_eligible'
// claimVerified: the server checked a signed flash-offer claim for this code.
export function codeStatus(productId, code, now = Date.now(), claimVerified = false) {
  const c = normaliseCode(code);
  if (!c) return 'none';
  const offer = OFFERS.find((o) => o.code === c);
  if (!offer) return 'invalid';
  if (offer.requiresClaim && !claimVerified) return 'invalid';
  if (offer.productId !== productId) return 'not_eligible';
  if (offer.startsAt && now < Date.parse(offer.startsAt)) return 'not_started';
  if (offer.endsAt && now >= Date.parse(offer.endsAt)) return 'expired';
  return 'valid';
}

// The quote every surface displays and the server charges.
// Precedence: a valid typed code wins; otherwise the live public offer is
// applied automatically; an invalid typed code never removes the public
// offer (the buyer just sees why their code didn't work). Never stacks.
export function quote({ productId, code, now = Date.now(), claimVerified = false }) {
  const product = PRODUCTS[productId];
  if (!product) throw new Error(`Unknown product: ${productId}`);

  const typedStatus = codeStatus(productId, code, now, claimVerified);
  const typed = typedStatus === 'valid' ? OFFERS.find((o) => o.code === normaliseCode(code)) : null;
  const auto = activePublicOffer(productId, now);
  const offer = typed || auto;

  const discountPaise = offer ? Math.min(offer.discountPaise, product.regularPaise) : 0;
  return {
    productId,
    currency: CURRENCY,
    regularPaise: product.regularPaise,
    discountPaise,
    totalPaise: product.regularPaise - discountPaise,
    appliedCode: offer ? offer.code : null,
    autoApplied: Boolean(offer && !typed),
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
