import { hasConsent, onConsentChange } from './consent.js';

// ============================================================
//  Meta Pixel — dataset "Kore360 - Website - Meta Pixels".
//
//  Marketing consent only: nothing loads, no cookie is set and no event is
//  sent until the visitor grants marketing consent. Revoking it clears _fbp
//  (consent.js) and reloads, because a loaded fbevents.js can't be unloaded.
//
//  Events (all deduplicated here so re-renders can't double-send):
//   PageView         first load + every client-side route change
//   ViewContent      once per arrival on /education/clarity-call
//   InitiateCheckout when a Razorpay payment link was created (checkout began)
//   Purchase         verified payment only, eventID = purchase_<holdId>, the
//                    same ID the server sends via Conversions API
//  Every call is wrapped so a tracking failure never affects booking/payment.
// ============================================================

export const META_PIXEL_ID = '4142540449382264';

let initialised = false;
let lastPageViewPath = null;

function ready() {
  return typeof window !== 'undefined' && hasConsent('marketing');
}

// Standard Meta base code, injected on demand instead of in index.html.
// Dev builds (vite dev) never contact Meta: a stub records calls on
// sessionStorage ('kore-dev-meta') so the flow can be tested without polluting the
// production dataset. Set VITE_META_PIXEL_LIVE=1 to load the real script.
function loadBase() {
  if (import.meta.env.DEV && !import.meta.env.VITE_META_PIXEL_LIVE) {
    if (window.fbq) return;
    // Log survives the Razorpay round-trip (sessionStorage) for testing.
    const log = () => { try { return JSON.parse(sessionStorage.getItem('kore-dev-meta') || '[]'); } catch { return []; } };
    window.fbq = (...args) => { const l = log(); l.push(args); try { sessionStorage.setItem('kore-dev-meta', JSON.stringify(l)); } catch { /* ignore */ } };
    return;
  }
  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
}

function init() {
  if (initialised) return true;
  if (!ready()) return false;
  try {
    loadBase();
    // autoConfig off: only the events below are sent (no automatic button
    // or form scraping), so nothing can double-count.
    window.fbq('set', 'autoConfig', false, META_PIXEL_ID);
    window.fbq('init', META_PIXEL_ID);
    initialised = true;
  } catch { /* never block the page */ }
  return initialised;
}

function send(event, params, eventID) {
  if (!init()) return;
  try {
    if (eventID) window.fbq('track', event, params || {}, { eventID });
    else window.fbq('track', event, params || {});
  } catch { /* ignore */ }
}

export function trackPageView(path) {
  if (path === lastPageViewPath) return; // re-render / StrictMode double effect
  if (!ready()) return;
  lastPageViewPath = path;
  send('PageView');
}

// Once per arrival on the offer page (keyed by the router's location key, so
// a re-render doesn't resend but navigating away and back does).
const viewedKeys = new Set();
export function trackClarityViewContent(locationKey, valueRupees) {
  if (viewedKeys.has(locationKey)) return;
  if (!ready()) return;
  viewedKeys.add(locationKey);
  // Next tick, so the route's PageView (sent from App, a parent effect that
  // runs after this page's effects) goes first.
  setTimeout(() => send('ViewContent', { content_name: '1:1 Clarity Call', content_ids: ['clarity'], content_type: 'product', currency: 'INR', value: valueRupees }), 0);
}

export function trackInitiateCheckout(holdId, valueRupees) {
  send('InitiateCheckout', { content_name: '1:1 Clarity Call', content_ids: ['clarity'], content_type: 'product', currency: 'INR', value: valueRupees, num_items: 1 }, `checkout_${holdId}`);
}

// Purchase: caller guarantees the payment was verified and dedupes per holdId.
export function trackPurchase(holdId, valueRupees) {
  send('Purchase', { content_name: '1:1 Clarity Call', content_ids: ['clarity'], content_type: 'product', currency: 'INR', value: valueRupees, num_items: 1 }, `purchase_${holdId}`);
}

// First-party Meta identifiers, passed to the server so Conversions API can
// match the same browser. Only read with marketing consent.
export function metaClickIds() {
  if (!ready()) return {};
  const get = (n) => document.cookie.split('; ').find((c) => c.startsWith(`${n}=`))?.split('=')[1];
  let fbc = get('_fbc');
  if (!fbc) {
    const fbclid = new URLSearchParams(window.location.search).get('fbclid') || sessionStorage.getItem('kore-fbclid');
    if (fbclid) fbc = `fb.1.${Date.now()}.${fbclid}`;
  }
  return { fbp: get('_fbp') || '', fbc: fbc || '' };
}

// Ads land with ?fbclid=… on whatever page; keep it for the session so the
// checkout (a few pages later) can still pass it on. Marketing consent only.
export function captureFbclid() {
  try {
    const id = new URLSearchParams(window.location.search).get('fbclid');
    if (id && hasConsent('marketing')) sessionStorage.setItem('kore-fbclid', id.slice(0, 500));
  } catch { /* ignore */ }
}

// Consent granted mid-visit: start the Pixel and count the current page.
onConsentChange((rec) => {
  if (rec.marketing) {
    captureFbclid();
    trackPageView(window.location.pathname + window.location.search);
  }
});
