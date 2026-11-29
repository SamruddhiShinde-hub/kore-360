import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { LINKS, SESSIONS } from '../data.js';
import { track } from '../lib/analytics.js';
import { formatINR } from '../lib/quote.js';
import { trackPurchase } from '../lib/metaPixel.js';
import { hasConsent } from '../lib/consent.js';
import '../booking.css';

// The Razorpay callback lands here. What we say comes from /api/checkout?action=status
// (our record + Razorpay), not from the callback's query string alone:
//  - paid + invite/e-book sent  → confirmed
//  - paid, fulfilment pending   → "payment received, confirming" (keeps polling)
//  - paid, fulfilment failed    → "payment received, delivery delayed" + support
//  - not paid / expired         → nothing charged, try again
// Analytics: `purchase` (revenue) fires once per order when payment is
// verified, at the amount actually charged; `booking_confirmed` /
// `ebook_access_issued` fire separately when fulfilment is recorded.

const POLL_MS = [1500, 2500, 4000, 6000, 8000, 10000];

function once(key, fn) {
  try {
    if (localStorage.getItem(key)) return;
    fn();
    localStorage.setItem(key, '1');
  } catch {
    fn();
  }
}

function slotText(iso) {
  return new Date(iso).toLocaleString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
}

export default function BookingConfirmed() {
  const [searchParams] = useSearchParams();
  const type = searchParams.get('type') === 'ebook' ? 'ebook' : 'session';
  const holdId = searchParams.get('holdId');
  const callbackPaid = searchParams.get('razorpay_payment_link_status') === 'paid';
  const [order, setOrder] = useState(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const attempt = useRef(0);

  useEffect(() => {
    if (!holdId) return undefined;
    let cancelled = false;
    let timer;
    const poll = () => {
      fetch(`/api/checkout?action=status&holdId=${encodeURIComponent(holdId)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((o) => {
          if (cancelled) return;
          setOrder(o);
          setCheckFailed(false);
          const settled = (o.state === 'paid' && o.fulfilment) || o.state === 'expired' || o.state === 'not_found' || (o.state === 'pending' && !callbackPaid);
          if (!settled && attempt.current < POLL_MS.length) timer = setTimeout(poll, POLL_MS[attempt.current++]);
        })
        .catch(() => {
          if (cancelled) return;
          setCheckFailed(true);
          if (attempt.current < POLL_MS.length) timer = setTimeout(poll, POLL_MS[attempt.current++]);
        });
    };
    poll();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [holdId, callbackPaid]);

  // Revenue: verified payment only, once per order, at the charged amount.
  useEffect(() => {
    if (!order || !holdId) return;
    const paid = order.state === 'paid' || order.state === 'paid_processing';
    if (paid && order.totalPaise) {
      const session = SESSIONS.find((s) => s.sessionId === order.productId);
      once(`kore-ev-purchase-${holdId}`, () => track('purchase', {
        transaction_id: holdId,
        currency: 'INR',
        value: order.totalPaise / 100,
        items: [{ item_id: order.productId, item_name: session?.name || order.productId, item_category: order.productId === 'ebook' ? 'ebook' : 'session', price: order.totalPaise / 100 }],
      }));
    }
    // Meta Purchase: Clarity Call only, verified payment only, amount Razorpay
    // actually collected, once per order (eventID matches the server CAPI event).
    if (paid && order.totalPaise && order.productId === 'clarity' && hasConsent('marketing')) {
      once(`kore-ev-meta-purchase-${holdId}`, () => trackPurchase(holdId, order.totalPaise / 100));
    }
    if (order.state === 'paid' && order.fulfilment === 'invite_sent') {
      once(`kore-ev-booked-${holdId}`, () => track('booking_confirmed', { transaction_id: holdId, item_id: order.productId }));
    }
    if (order.state === 'paid' && order.fulfilment === 'ebook_sent') {
      once(`kore-ev-ebook-${holdId}`, () => track('ebook_access_issued', { transaction_id: holdId, item_id: 'ebook' }));
    }
  }, [order, holdId]);

  let eyebrow = 'CHECKING';
  let title = 'Checking your payment…';
  let intro = 'This usually takes a few seconds. Please keep this page open.';
  let body = null;
  let cta = { to: '/', label: 'Back to home' };

  const state = order?.state;
  const amount = order?.totalPaise ? formatINR(order.totalPaise) : null;
  const supportLine = (
    <>Email <a href={`mailto:${LINKS.email}`}>{LINKS.email}</a> with your name and payment reference, or see <Link to={type === 'ebook' ? '/education/faq#missing-email' : '/education/faq#missing-invite'}>the FAQ</Link>.</>
  );

  if (!holdId) {
    title = 'We couldn\'t find this order';
    intro = 'The link is missing its order reference.';
    body = <>If you paid, your receipt from Razorpay has the payment reference. {supportLine}</>;
  } else if (state === 'paid' && (order.fulfilment === 'invite_sent' || order.fulfilment === 'ebook_sent')) {
    eyebrow = 'CONFIRMED';
    title = type === 'ebook' ? 'Your e-book is on its way' : 'You\'re booked in';
    intro = type === 'ebook'
      ? `Payment of ${amount} received. Your personal reading link has been emailed to you.`
      : `Payment of ${amount} received for ${order.slotStart ? `${slotText(order.slotStart)} IST` : 'your Clarity Call'}. The Google Meet invite has been sent to your email.`;
    body = type === 'ebook'
      ? <>The link opens the e-book in your browser. Not there in 15 minutes? Check spam, then {supportLine}</>
      : <>Not in your inbox in 15 minutes? Check spam. Gmail may flag a first invite from an unknown sender: add {LINKS.email} to your contacts. Still nothing? {supportLine}</>;
  } else if (state === 'paid' && (order.fulfilment === 'invite_failed' || order.fulfilment === 'ebook_failed' || order.fulfilment === 'slot_conflict')) {
    eyebrow = 'PAYMENT RECEIVED';
    title = 'Payment received. Your confirmation is delayed';
    intro = order.fulfilment === 'slot_conflict'
      ? 'Your payment went through after the hold on your time ended, and that time has since been booked. We\'ve been alerted and will email you to pick a new time or refund you.'
      : `Your payment${amount ? ` of ${amount}` : ''} is safe and recorded. ${type === 'ebook' ? 'Sending your reading link' : 'Sending your calendar invite'} hit a problem and we've been alerted to send it manually.`;
    body = <>You don't need to pay again. {supportLine}</>;
  } else if (state === 'paid' || state === 'paid_processing' || (callbackPaid && (state === 'pending' || !order))) {
    eyebrow = 'PAYMENT RECEIVED';
    title = 'Payment received. Confirming your booking';
    intro = type === 'ebook'
      ? 'Razorpay has confirmed your payment. Your reading link is being emailed now.'
      : 'Razorpay has confirmed your payment. Your calendar invite is being sent now; this page updates on its own.';
    body = attempt.current >= POLL_MS.length
      ? <>This is taking longer than usual, but your payment is recorded and you don't need to pay again. {supportLine}</>
      : null;
  } else if (state === 'pending' || state === 'expired') {
    eyebrow = 'NOT COMPLETED';
    title = 'Payment not completed';
    intro = 'No payment was recorded for this booking, so nothing was charged. The time you picked has been released.';
    body = <>If money did leave your account, {supportLine}</>;
    cta = type === 'ebook' ? { to: '/education/ebook', label: 'Back to the e-book' } : { to: '/education/clarity-call', label: 'Choose a time again' };
  } else if (state === 'not_found') {
    title = 'We couldn\'t find this order';
    intro = 'If you paid, your Razorpay receipt has the payment reference.';
    body = supportLine;
  } else if (checkFailed) {
    intro = 'We couldn\'t reach our server to check. Retrying…';
  }

  return (
    <>
      <PageMeta title="Payment status" description="Your KORE 360 order status." path="/booking-confirmed" />
      <PageHeader eyebrow={eyebrow} title={title} intro={intro} />
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '56px 32px 96px', textAlign: 'center' }} aria-live="polite">
        {body && <p className="bc-body" style={{ fontSize: '15.5px', lineHeight: 1.6, color: 'var(--text-muted)', margin: '0 0 32px' }}>{body}</p>}
        <Link to={cta.to} className="hx-btn hx-btn--primary">{cta.label}</Link>
      </div>
    </>
  );
}
