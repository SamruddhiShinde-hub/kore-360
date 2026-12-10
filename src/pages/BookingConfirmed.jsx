import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { LINKS, SESSIONS } from '../data.js';
import { track, priceToNumber } from '../lib/analytics.js';
import { trackPurchase } from '../lib/metaPixel.js';
import { hasConsent } from '../lib/consent.js';

const COPY = {
  webinar: {
    title: 'Payment received',
    intro: 'Your spot is confirmed. A calendar invite for the session is on its way to your email — it can take a couple of minutes to arrive. The joining link will be emailed to you before the session starts.',
    followUp: `If you don't see the invite within 15 minutes, check your spam folder. Gmail may also flag it as coming from an unknown sender the first time — add ${LINKS.email} to your contacts so it comes through cleanly. Reach out if it still doesn't show up and we'll sort it out.`,
  },
  ebook: {
    title: 'Payment received',
    intro: "Your e-book is on its way — check your email for your personal reading link. It can take a couple of minutes to arrive.",
    followUp: "If you don't see it within 15 minutes, check your spam folder or reach out and we'll sort it out.",
  },
  session: {
    title: 'Payment received',
    // Gmail/Calendar flags first-time invites from a sender it hasn't seen
    // the recipient interact with before as "unknown sender" and may not
    // auto-add them to the calendar — adding the sender to contacts is the
    // only real fix for that (nothing on our end can override it).
    intro: 'Your slot is confirmed. A calendar invite with the Google Meet link is on its way to your email — it can take a couple of minutes to arrive.',
    followUp: `If you don't see the invite within 15 minutes, check your spam folder. Gmail may also flag it as coming from an unknown sender the first time — add ${LINKS.email} to your contacts so it comes through cleanly. Reach out if it still doesn't show up and we'll sort it out.`,
  },
};

export default function BookingConfirmed() {
  const [searchParams] = useSearchParams();
  const type = searchParams.get('type');
  const holdId = searchParams.get('holdId');
  const copy = COPY[type] || COPY.session;
  // Set on the Razorpay callback URL by create-payment-link when the order
  // used a bonus-e-book code (XMAS50). Only shown once Razorpay says paid.
  const bonusEbook = searchParams.get('bonus') === 'ebook'
    && searchParams.get('razorpay_payment_link_status') === 'paid';

  useEffect(() => {
    // Razorpay appends its own status param to this callback URL — only
    // count it as revenue when the payment actually went through, so an
    // abandoned or cancelled attempt landing here doesn't inflate GA4.
    const paid = searchParams.get('razorpay_payment_link_status') === 'paid';
    if (!paid || !holdId) return;
    const session = SESSIONS.find((s) => s.sessionId === type);
    if (!session) return;
    track('purchase', {
      transaction_id: holdId, // same holdId on a refresh = GA4 dedupes it, no double-counted sale
      currency: 'INR',
      value: priceToNumber(session.price),
      items: [{ item_id: session.sessionId, item_name: session.name, item_category: 'session', price: priceToNumber(session.price) }],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Meta Purchase (Clarity Call only): fired only after our server confirms
  // with Razorpay that the payment is paid, at the amount actually charged,
  // once per order (eventID purchase_<holdId>, shared with the server-side
  // Conversions API event). The URL's status param alone never counts.
  useEffect(() => {
    if (type !== 'clarity' || !holdId || !hasConsent('marketing')) return undefined;
    const key = `kore-ev-meta-purchase-${holdId}`;
    try { if (localStorage.getItem(key)) return undefined; } catch { /* ignore */ }
    let cancelled = false;
    let tries = 0;
    const check = () => {
      fetch(`/api/checkout?action=status&holdId=${encodeURIComponent(holdId)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((o) => {
          if (cancelled || !o) return;
          if ((o.state === 'paid' || o.state === 'paid_processing') && o.productId === 'clarity' && o.totalPaise) {
            try { localStorage.setItem(key, '1'); } catch { /* ignore */ }
            trackPurchase(holdId, o.totalPaise / 100);
          } else if (o.state === 'pending' && tries++ < 5) {
            setTimeout(check, 3000);
          }
        })
        .catch(() => {});
    };
    check();
    return () => { cancelled = true; };
  }, [type, holdId]);

  return (
    <>
      <PageMeta title="Payment Confirmed" description="Your KORE 360 purchase is confirmed." path="/booking-confirmed" />
      <PageHeader eyebrow="CONFIRMED" title={copy.title} intro={copy.intro} />
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '72px 32px 96px', textAlign: 'center' }}>
        {bonusEbook && (
          <div role="status" style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', textAlign: 'left', margin: '0 auto 32px', maxWidth: '560px', padding: '18px 20px', borderRadius: '12px', border: '1px solid rgba(34,197,94,0.45)', background: 'rgba(34,197,94,0.07)' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginTop: '2px' }}>
              <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
            </svg>
            <div>
              <div style={{ fontSize: '16.5px', fontWeight: 800, color: 'var(--text)', marginBottom: '4px' }}>Your free e-book is in your inbox</div>
              <div style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)' }}>
                We've emailed you Behind the Field with your XMAS50 booking. It arrives separately from your calendar invite; check spam if you don't see it in a few minutes.
              </div>
            </div>
          </div>
        )}
        <p style={{ fontSize: '15.5px', lineHeight: 1.6, color: 'var(--text-muted)', margin: '0 0 32px' }}>
          {copy.followUp}
        </p>
        <Link to="/" className="btn-accent" style={{ display: 'inline-flex', alignItems: 'center', fontSize: '16px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', padding: '15px 26px', borderRadius: '8px' }}>
          Back to home
        </Link>
      </div>
    </>
  );
}
