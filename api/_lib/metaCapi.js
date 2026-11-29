import crypto from 'crypto';

// ============================================================
//  Meta Conversions API — server-side Purchase for the Clarity Call.
//
//  Sent from the verified Razorpay webhook (payment_link.paid), so it counts
//  buyers who pay and close the Razorpay tab without returning. Same event
//  name and event_id (purchase_<holdId>) as the browser Pixel, so Meta
//  deduplicates the pair.
//
//  Only sent when the buyer had granted marketing consent at checkout (the
//  browser passes that flag; it travels in the Razorpay link's notes).
//  Needs env vars (Vercel → Settings → Environment Variables):
//    META_CAPI_TOKEN        access token for dataset 4142540449382264 (secret)
//    META_TEST_EVENT_CODE   optional; routes events to Events Manager → Test events
//  Without META_CAPI_TOKEN this is a no-op. Never throws.
// ============================================================

export const META_PIXEL_ID = '4142540449382264';
const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v21.0';

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const normEmail = (e) => (e || '').trim().toLowerCase();
const normPhone = (p) => {
  const d = (p || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length === 10 ? `91${d}` : d; // Indian numbers without country code
};

// Pure: builds the request body (exported for tests).
export function buildPurchaseEvent({ holdId, amountPaise, email, phone, notes = {}, eventTime = Math.floor(Date.now() / 1000) }) {
  const userData = {};
  if (normEmail(email)) userData.em = [sha256(normEmail(email))];
  if (normPhone(phone)) userData.ph = [sha256(normPhone(phone))];
  if (notes.meta_fbp) userData.fbp = notes.meta_fbp;
  if (notes.meta_fbc) userData.fbc = notes.meta_fbc;
  if (notes.meta_ip) userData.client_ip_address = notes.meta_ip;
  if (notes.meta_ua) userData.client_user_agent = notes.meta_ua;
  return {
    event_name: 'Purchase',
    event_time: eventTime,
    event_id: `purchase_${holdId}`,
    action_source: 'website',
    event_source_url: notes.meta_url || 'https://www.kore360.in/education/clarity-call',
    user_data: userData,
    custom_data: {
      currency: 'INR',
      value: Number(amountPaise) / 100,
      content_name: '1:1 Clarity Call',
      content_ids: ['clarity'],
      content_type: 'product',
      order_id: holdId,
    },
  };
}

export async function sendPurchase({ holdId, amountPaise, email, phone, notes = {}, fetchImpl = fetch }) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return { sent: false, reason: 'no_token' };
  if (notes.meta_consent !== '1') return { sent: false, reason: 'no_consent' };
  if (!holdId || !Number(amountPaise)) return { sent: false, reason: 'missing_data' };

  const body = { data: [buildPurchaseEvent({ holdId, amountPaise, email, phone, notes })] };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetchImpl(`https://graph.facebook.com/${GRAPH_VERSION}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal,
    });
    if (!r.ok) {
      console.error('meta capi: non-200', r.status, (await r.text().catch(() => '')).slice(0, 300));
      return { sent: false, reason: `http_${r.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error('meta capi: request failed', err?.message);
    return { sent: false, reason: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

// Razorpay note values must be strings ≤ 256 chars.
export function metaNotes(meta, req) {
  if (!meta || meta.consent !== true) return { meta_consent: '0' };
  const clip = (v) => (typeof v === 'string' ? v.slice(0, 255) : '');
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '').split(',')[0].trim();
  return {
    meta_consent: '1',
    meta_fbp: clip(meta.fbp),
    meta_fbc: clip(meta.fbc),
    meta_url: clip(meta.url),
    meta_ip: clip(ip),
    meta_ua: clip(String(req.headers['user-agent'] || '')),
  };
}
