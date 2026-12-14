// Dev-only stand-in for /api/* so the booking journey can be exercised
// without touching the production Google Sheet, Calendar or Razorpay.
// Enabled only with `MOCK_API=1 npm run dev`; never part of a build.
// Scenarios: fetch('/api/__mock?scenario=slot_taken|price_changed|server_error|no_slots|webhook_delayed|invite_failed|none')
import { quote, PRODUCTS } from '../api/_lib/pricing.js';
import { issueOffer, claimOffer, isValidClaim } from '../api/_lib/flashOffer.js';
import { offeredClarityHours, simulatedBookedClarityHours } from '../api/_lib/config.js';

const FIXED_HOURS = [9, 11, 15, 19, 21];
const holds = new Map();
let scenario = 'none';
let failOnce = false;

function istDate(dateStr, h) { return new Date(`${dateStr}T${String(h).padStart(2, '0')}:00:00+05:30`); }
function json(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); }
function readBody(req) { return new Promise((r) => { let d = ''; req.on('data', (c) => { d += c; }); req.on('end', () => { try { r(JSON.parse(d || '{}')); } catch { r({}); } }); }); }

export default function mockApi() {
  return {
    name: 'kore-mock-api',
    apply: 'serve',
    configureServer(server) {
      if (process.env.MOCK_API !== '1') return;
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://x');
        if (!url.pathname.startsWith('/api/')) return next();
        let p = url.pathname.slice(5);
        // Source modules under /api (e.g. /api/_lib/pricing.js imported by the
        // client) are Vite's to serve, not endpoints.
        if (p.includes('/') || p.includes('.')) return next();
        const q = Object.fromEntries(url.searchParams);

        if (p === '__mock') { scenario = q.scenario || 'none'; failOnce = true; return json(res, 200, { scenario }); }

        if (p === 'checkout') { if (q.action === 'quote') p = 'quote'; else if (q.action === 'status') p = 'order-status'; }

        if (p === 'checkout' && (q.action === 'flash-offer' || q.action === 'flash-claim')) {
          process.env.EBOOK_TOKEN_SECRET ||= 'dev-only-flash-secret';
          if (q.action === 'flash-offer') return json(res, 200, issueOffer(Date.now(), q.product));
          const r = claimOffer((await readBody(req)).offerToken);
          if (r.error === 'expired') return json(res, 410, { code: 'expired', error: 'Sorry, this offer has expired.' });
          if (r.error) return json(res, 400, { code: 'invalid', error: 'This offer is not valid.' });
          return json(res, 200, { ...r, serverTime: Date.now() });
        }

        if (p === 'quote') {
          if (!PRODUCTS[q.product]) return json(res, 400, { error: 'Invalid product' });
          return json(res, 200, { quote: quote({ productId: q.product, code: q.code }), serverTime: Date.now() });
        }

        if (p === 'availability-range') {
          const start = new Date(`${q.start}T00:00:00+05:30`).getTime();
          const days = [];
          for (let i = 0; i < Number(q.days || 21); i++) {
            const date = new Date(start + i * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
            const all = scenario === 'no_slots' ? [] : FIXED_HOURS.map((h) => ({ h, iso: istDate(date, h).toISOString() })).filter((x) => new Date(x.iso).getTime() > Date.now() + 2 * 3600000);
            const offered = offeredClarityHours(date);
            const shownBooked = simulatedBookedClarityHours(date);
            const paid = [...holds.values()].filter((h) => h.status === 'paid').map((h) => h.slotStart);
            const pending = [...holds.values()].filter((h) => h.status === 'hold').map((h) => h.slotStart);
            const stateOf = (x) => (paid.includes(x.iso) || (!offered.includes(x.h) && shownBooked.includes(x.h)) ? 'booked' : !offered.includes(x.h) || pending.includes(x.iso) ? 'unavailable' : 'available');
            days.push({
              date,
              slots: all.filter((x) => stateOf(x) === 'available').map((x) => x.iso),
              bookedSlots: all.filter((x) => stateOf(x) === 'booked').map((x) => x.iso),
              unavailableSlots: all.filter((x) => stateOf(x) === 'unavailable').map((x) => x.iso),
            });
          }
          return json(res, 200, { days });
        }

        if (p === 'create-hold' || p === 'create-ebook-order') {
          const b = await readBody(req);
          if (b.replaceHoldId && holds.get(b.replaceHoldId)?.status === 'hold') holds.get(b.replaceHoldId).status = 'released';
          if (scenario === 'slot_taken' && failOnce) { failOnce = false; return json(res, 409, { code: 'slot_unavailable', error: 'That time was just taken. Your details are saved: pick another time to continue.' }); }
          const holdId = `mock-${Math.random().toString(36).slice(2, 10)}`;
          holds.set(holdId, { holdId, sessionId: p === 'create-ebook-order' ? 'ebook' : b.sessionId, slotStart: b.slotStart, status: 'hold', createdAt: Date.now() });
          return json(res, 200, { holdId, createdAt: Date.now() });
        }

        if (p === 'create-payment-link') {
          const b = await readBody(req);
          const h = holds.get(b.holdId);
          if (!h) return json(res, 404, { code: 'hold_not_found', error: 'Hold not found' });
          if (scenario === 'server_error' && failOnce) { failOnce = false; return json(res, 500, { code: 'server_error', error: 'Could not start payment. Nothing was charged — please try again.' }); }
          const claimVerified = Boolean(b.flashClaim) && isValidClaim(b.flashClaim, h.sessionId);
          let qt = quote({ productId: h.sessionId, code: b.couponCode, claimVerified });
          if (scenario === 'price_changed' && failOnce) { qt = quote({ productId: h.sessionId, code: b.couponCode, now: Date.parse('2027-01-02T00:00:00+05:30') }); }
          if (b.expectedTotalPaise !== undefined && Number(b.expectedTotalPaise) !== qt.totalPaise) {
            if (scenario === 'price_changed') failOnce = false;
            return json(res, 409, { code: 'price_changed', error: 'The price changed.', quote: qt });
          }
          h.amountPaise = qt.totalPaise;
          return json(res, 200, { url: `/booking-confirmed?holdId=${h.holdId}&type=${h.sessionId}${qt.appliedCode === 'XMAS50' ? '&bonus=ebook' : ''}&razorpay_payment_link_status=paid&mock=1`, quote: qt });
        }

        if (p === 'order-status') {
          const h = holds.get(q.holdId);
          if (!h) return json(res, 200, { state: 'not_found' });
          if (scenario === 'webhook_delayed' && !h.polled) { h.polled = true; return json(res, 200, { state: 'paid_processing', productId: h.sessionId, totalPaise: h.amountPaise, fulfilment: '' }); }
          h.status = 'paid';
          const fulfilment = h.sessionId === 'ebook' ? 'ebook_sent' : scenario === 'invite_failed' ? 'invite_failed' : 'invite_sent';
          return json(res, 200, { state: 'paid', productId: h.sessionId, totalPaise: h.amountPaise, slotStart: h.slotStart, fulfilment });
        }

        if (p === 'submit-league-enquiry' || p === 'submit-connect-lead') {
          const b = await readBody(req);
          console.log('[mock] enquiry received', { form: b.form, eventType: b.eventType, capability: b.capabilityId, sourceCta: b.sourceCta });
          if (scenario === 'server_error') return json(res, 502, { error: "We couldn't send your enquiry just now. Please try again." });
          if (b.form === 'brief' && (!b.fullName || !b.email || !b.phone || !b.eventType || !b.message)) return json(res, 400, { error: 'Please check the highlighted fields.', fields: { message: 'Required' } });
          await new Promise((r) => setTimeout(r, 600));
          return json(res, 200, { success: true });
        }

        return json(res, 501, { error: `mock: /api/${p} not implemented` });
      });
    },
  };
}
