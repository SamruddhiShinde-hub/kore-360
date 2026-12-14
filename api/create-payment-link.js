import { getSiteUrl } from './_lib/siteUrl.js';
import { getSession, HOLD_LINKABLE_SECONDS, PAYMENT_LINK_TTL_MINUTES } from './_lib/config.js';
import { quote, grantsBonusEbook, requiresClaim } from './_lib/pricing.js';
import { findBookingByHoldId, updateBookingRow } from './_lib/sheet.js';
import { getRazorpayClient } from './_lib/razorpay.js';
import { metaNotes } from './_lib/metaCapi.js';
import { isValidClaim } from './_lib/flashOffer.js';

// Turns a hold into a Razorpay payment link. The price is computed here,
// server-side, from pricing.js — never taken from the client. The client
// sends the total it showed the buyer (expectedTotalPaise); if that no
// longer matches (e.g. XMAS50 ended between selection and payment), no link
// is created and the client must get a fresh confirmation of the new amount.
//
// Safe to retry: a second call for the same hold and same amount returns the
// existing unpaid link instead of creating a duplicate.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { holdId, couponCode, expectedTotalPaise, meta, flashClaim } = req.body || {};
  if (!holdId || typeof holdId !== 'string') return res.status(400).json({ error: 'Missing holdId' });

  try {
    const booking = await findBookingByHoldId(holdId);
    if (!booking) return res.status(404).json({ code: 'hold_not_found', error: 'Hold not found' });
    if (booking.status === 'paid') return res.status(409).json({ code: 'already_paid', error: 'This booking is already paid.' });
    if (booking.status !== 'hold') return res.status(409).json({ code: 'hold_expired', error: 'Your hold on this time ended. We\'ll re-check it for you.' });

    // FLASH99 only prices in with an unexpired server-signed claim.
    const claimVerified = Boolean(flashClaim) && isValidClaim(flashClaim, booking.sessionId);
    const q = quote({ productId: booking.sessionId, code: couponCode, claimVerified });
    if (expectedTotalPaise !== undefined && Number(expectedTotalPaise) !== q.totalPaise) {
      return res.status(409).json({ code: 'price_changed', error: 'The price changed.', quote: q });
    }

    const razorpay = getRazorpayClient();

    // Idempotent retry: reuse the unpaid link already made for this hold.
    if (booking.paymentLinkId) {
      try {
        const existing = await razorpay.paymentLink.fetch(booking.paymentLinkId);
        if (existing.status === 'created' && Number(existing.amount) === q.totalPaise) {
          return res.status(200).json({ url: existing.short_url, quote: q, reused: true });
        }
        if (existing.status === 'paid') return res.status(409).json({ code: 'already_paid', error: 'This booking is already paid.' });
        if (existing.status === 'created') await razorpay.paymentLink.cancel(booking.paymentLinkId).catch(() => {});
      } catch (err) {
        console.warn('create-payment-link: could not fetch previous link', err?.message);
      }
    }

    // A link may only be created right after the hold, so its expiry never
    // outlives the slot block (see HOLD_TTL_MINUTES in config.js).
    const ageSeconds = (Date.now() - new Date(booking.createdAt).getTime()) / 1000;
    if (ageSeconds > HOLD_LINKABLE_SECONDS) {
      return res.status(409).json({ code: 'hold_stale', error: 'Re-checking your time…' });
    }

    const session = getSession(booking.sessionId);
    const siteUrl = getSiteUrl();
    const link = await razorpay.paymentLink.create({
      amount: q.totalPaise,
      currency: q.currency,
      accept_partial: false,
      expire_by: Math.floor(Date.now() / 1000) + PAYMENT_LINK_TTL_MINUTES * 60,
      description: `${session.name} — KORE 360`,
      customer: { name: booking.userName, email: booking.userEmail },
      // No emailed link for the flash price: it would let the buyer close the
      // site and still pay the discounted amount from their inbox.
      notify: { sms: false, email: !requiresClaim(q.appliedCode) },
      // meta_* notes: marketing-consent flag + Meta browser IDs, read back by
      // the webhook for the Conversions API Purchase (see _lib/metaCapi.js).
      notes: { holdId, sessionId: booking.sessionId, totalPaise: String(q.totalPaise), couponCode: q.appliedCode || '', ...(booking.sessionId === 'clarity' ? metaNotes(meta, req) : {}) },
      callback_url: `${siteUrl}/booking-confirmed?holdId=${holdId}&type=${booking.sessionId}${grantsBonusEbook(q.appliedCode) ? '&bonus=ebook' : ''}`,
      callback_method: 'get',
    });

    await updateBookingRow(booking._rowNumber, { paymentLinkId: link.id, amountPaise: String(q.totalPaise), couponCode: q.appliedCode || '' });

    res.status(200).json({ url: link.short_url, quote: q });
  } catch (err) {
    console.error('create-payment-link error', err);
    res.status(500).json({ code: 'server_error', error: 'Could not start payment. Nothing was charged — please try again.' });
  }
}
