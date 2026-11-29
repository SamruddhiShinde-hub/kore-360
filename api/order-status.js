import { findBookingByHoldId } from './_lib/sheet.js';
import { getRazorpayClient } from './_lib/razorpay.js';

// What the confirmation page needs to say, keyed by the unguessable holdId
// from the Razorpay callback URL. Returns no personal data.
//   state: paid | paid_processing | pending | expired | not_found
//   paid_processing = Razorpay says paid, our webhook hasn't finished yet.
//   fulfilment: '' | invite_sent | invite_failed | ebook_sent | ebook_failed
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { holdId } = req.query || {};
  if (!holdId || typeof holdId !== 'string' || holdId.length > 80) return res.status(400).json({ error: 'Invalid holdId' });
  res.setHeader('Cache-Control', 'no-store');

  try {
    const b = await findBookingByHoldId(holdId);
    if (!b) return res.status(200).json({ state: 'not_found' });
    const base = { productId: b.sessionId, totalPaise: Number(b.amountPaise) || null, slotStart: b.sessionId === 'ebook' ? null : b.slotStart, fulfilment: b.fulfilment || '' };

    if (b.status === 'paid') return res.status(200).json({ ...base, state: 'paid' });

    if (b.paymentLinkId) {
      try {
        const link = await getRazorpayClient().paymentLink.fetch(b.paymentLinkId);
        if (link.status === 'paid') return res.status(200).json({ ...base, totalPaise: Number(link.amount_paid) || base.totalPaise, state: 'paid_processing' });
      } catch (err) {
        console.warn('order-status: link fetch failed', err?.message);
      }
    }
    return res.status(200).json({ ...base, state: b.status === 'hold' ? 'pending' : 'expired' });
  } catch (err) {
    console.error('order-status error', err);
    res.status(500).json({ error: 'Could not check order' });
  }
}
