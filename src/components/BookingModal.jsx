import { useEffect, useMemo, useRef, useState } from 'react';
import { track, priceToNumber } from '../lib/analytics.js';
import { SESSIONS, getClarityPricing, discountPercent, XMAS_COUPON_CODE, XMAS_COUPON_ENDS } from '../data.js';
import CheckoutConsent from './CheckoutConsent.jsx';
import { CLARITY_FLASH_OFFER, formatINR } from '../../api/_lib/pricing.js';
import { CLARITY_FLASH_TOTAL_PAISE } from './ClarityOfferPopup.jsx';
import { trackInitiateCheckout, metaClickIds } from '../lib/metaPixel.js';
import { hasConsent } from '../lib/consent.js';

// What the server needs to send the same Purchase via Conversions API:
// whether this buyer allowed marketing tracking, plus Meta's browser IDs.
function metaContext() {
  if (!hasConsent('marketing')) return { consent: false };
  return { consent: true, ...metaClickIds(), url: window.location.href.split('#')[0] };
}

const DAYS_AHEAD = 21;

// Tap-to-apply offers shown under the Clarity Call coupon field. Display
// only: the server (api/_lib/pricing.js) decides what a code is worth.
const CLARITY_OFFERS = [
  {
    code: XMAS_COUPON_CODE,
    endsAt: Date.parse(XMAS_COUPON_ENDS),
    title: 'Flat 50% off + free e-book',
    detail: 'Pay ₹999. Behind the Field e-book sent to your inbox. Till 31 Dec.',
  },
];

function OfferCard({ offer, applied, onApply, onRemove }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '11px 12px', borderRadius: '10px', border: `1px dashed ${applied ? '#22c55e' : 'rgba(var(--border-rgb),0.28)'}`, background: applied ? 'rgba(34,197,94,0.06)' : 'transparent' }}>
      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.06em', padding: '2px 7px', borderRadius: '5px', border: '1px solid rgba(var(--border-rgb),0.22)', color: 'var(--text)' }}>{offer.code}</span>
          <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text)' }}>{offer.title}</span>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.4 }}>{offer.detail}</div>
      </div>
      {applied ? (
        <button type="button" onClick={onRemove} style={{ flex: 'none', fontFamily: 'inherit', fontSize: '12.5px', fontWeight: 800, letterSpacing: '0.04em', background: 'none', border: 'none', padding: '6px 2px', cursor: 'pointer', color: '#22c55e' }}>
          APPLIED ✓
        </button>
      ) : (
        <button type="button" onClick={onApply} aria-label={`Apply coupon ${offer.code}`} style={{ flex: 'none', fontFamily: 'inherit', fontSize: '12.5px', fontWeight: 800, letterSpacing: '0.04em', background: 'none', border: 'none', padding: '6px 2px', cursor: 'pointer', color: 'var(--kore-orange-text)' }}>
          APPLY
        </button>
      )}
    </div>
  );
}

function toDateKey(date) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function upcomingDates() {
  const dates = [];
  const now = new Date();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    dates.push(d);
  }
  return dates;
}

export default function BookingModal({ sessionId, sessionName, price, initialSlot, flashClaim = null, onClose }) {
  // Callers that already picked a slot themselves (e.g. the Clarity Call page's
  // own day/time picker) skip straight to the name/email step — no need to
  // re-fetch or re-show a picker for a slot that's already chosen.
  const [step, setStep] = useState(initialSlot ? 'details' : 'picker'); // picker | details | redirecting | error
  const [selectedDate, setSelectedDate] = useState(null);
  const [slots, setSlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [isFixed, setIsFixed] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(initialSlot || null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  // Only surface "Invalid coupon code" once they've actually tried to check
  // out with it — not on every keystroke while they're still typing it in.
  const [couponAttempted, setCouponAttempted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const selectedDateBtnRef = useRef(null);
  const skipPicker = isFixed || Boolean(initialSlot);

  const dates = useMemo(() => upcomingDates(), []);

  // Combine available + already-booked slots into one time-sorted list so
  // booked times still show up (greyed out, unselectable) instead of just
  // vanishing from the grid.
  const displaySlots = useMemo(() => {
    const available = slots.map((time) => ({ time, booked: false }));
    const booked = bookedSlots.map((time) => ({ time, booked: true }));
    return [...available, ...booked].sort((a, b) => new Date(a.time) - new Date(b.time));
  }, [slots, bookedSlots]);

  // The Clarity Call's ₹999 rate is coupon-gated, not automatic — re-derive
  // it from whatever's currently typed into the coupon field so the price
  // shown here always matches what Razorpay will actually charge.
  const clarityPricing = sessionId === 'clarity' ? getClarityPricing(couponCode) : null;
  // A claimed popup offer (Clarity Call page) replaces the coupon field.
  const flashActive = sessionId === 'clarity' && Boolean(flashClaim);
  const displayPrice = flashActive ? formatINR(CLARITY_FLASH_TOTAL_PAISE) : clarityPricing ? clarityPricing.price : price;

  // Non-clarity sessions (e-book) carry a static promo on their SESSIONS
  // entry instead of clarity's date-dependent one — fall back to that so the
  // modal shows the same strikethrough/badge as the page it was opened from.
  const staticSession = !clarityPricing ? SESSIONS.find((s) => s.sessionId === sessionId) : null;
  const promoActive = clarityPricing ? clarityPricing.promoActive : Boolean(staticSession?.promoActive);
  const originalPrice = flashActive ? clarityPricing.price : clarityPricing ? clarityPricing.originalPrice : staticSession?.originalPrice;

  useEffect(() => {
    track('begin_checkout', {
      currency: 'INR',
      value: priceToNumber(displayPrice),
      items: [{ item_id: sessionId, item_name: sessionName, item_category: 'session', price: priceToNumber(displayPrice) }],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // window.location.href never returns — once redirecting to Razorpay, this
  // component's JS stays frozen mid-flight forever. If the buyer hits the
  // browser's Back button, Safari/Chrome restore that exact frozen state
  // from the back-forward cache: step stuck on 'redirecting', button stuck
  // disabled, no way to retry. `pageshow` with `persisted: true` fires
  // whenever the page comes back from that cache — reset out of the dead
  // end so the form (and coupon field) are usable again.
  useEffect(() => {
    const handlePageShow = (e) => {
      if (e.persisted) setStep((s) => (s === 'redirecting' ? 'details' : s));
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  // Default to the first upcoming day that actually has open slots (not just
  // "today") — sessions like the fixed-date webinar would otherwise open on
  // a dead-end "no slots available" day that most people won't scroll past.
  useEffect(() => {
    if (initialSlot || !dates.length || selectedDate) return;
    let cancelled = false;
    (async () => {
      for (const d of dates) {
        if (cancelled) return;
        try {
          const res = await fetch(`/api/availability?sessionId=${encodeURIComponent(sessionId)}&date=${toDateKey(d)}`);
          const data = await res.json();
          if (cancelled) return;
          if ((data.slots || []).length > 0) {
            setSelectedDate(d);
            return;
          }
        } catch {
          // try the next date
        }
      }
      if (!cancelled) setSelectedDate(dates[0]);
    })();
    return () => { cancelled = true; };
  }, [dates, selectedDate, sessionId]);

  useEffect(() => {
    selectedDateBtnRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selectedDate]);

  useEffect(() => {
    if (initialSlot || !selectedDate) return;
    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot(null);
    const dateKey = toDateKey(selectedDate);
    fetch(`/api/availability?sessionId=${encodeURIComponent(sessionId)}&date=${dateKey}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const fetchedSlots = data.slots || [];
        setSlots(fetchedSlots);
        setBookedSlots(data.bookedSlots || []);
        setIsFixed(Boolean(data.fixed));
        // Fixed sessions (e.g. the webinar) have exactly one possible slot —
        // no picker needed, just book it.
        if (data.fixed && fetchedSlots.length === 1) setSelectedSlot(fetchedSlots[0]);
      })
      .catch(() => { if (!cancelled) { setSlots([]); setBookedSlots([]); } })
      .finally(() => { if (!cancelled) setSlotsLoading(false); });
    return () => { cancelled = true; };
  }, [selectedDate, sessionId]);

  // Fixed sessions have nothing to pick — skip straight to the name/email
  // form instead of showing a "WHEN: ... · Continue" screen with no choice
  // to make.
  useEffect(() => {
    if (isFixed && selectedSlot && step === 'picker') setStep('details');
  }, [isFixed, selectedSlot, step]);

  const handleClose = (e) => {
    e?.stopPropagation();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // A coupon was typed but doesn't match — surface "Invalid coupon code"
    // now (this is the one moment we show it) and stop short of booking,
    // rather than silently charging the regular price or booking the slot.
    if (sessionId === 'clarity' && !flashActive && couponCode.trim() && !clarityPricing.couponValid) {
      setCouponAttempted(true);
      return;
    }
    setErrorMsg('');
    setStep('redirecting');
    try {
      const holdRes = await fetch('/api/create-hold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, slotStart: selectedSlot, userName: name, userEmail: email, userPhone: phone }),
      });
      const holdData = await holdRes.json();
      if (!holdRes.ok) throw new Error(holdData.error || 'That slot is no longer available.');

      const linkRes = await fetch('/api/create-payment-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(flashActive
          ? { holdId: holdData.holdId, couponCode: CLARITY_FLASH_OFFER.code, flashClaim: flashClaim.claimToken, expectedTotalPaise: CLARITY_FLASH_TOTAL_PAISE, meta: metaContext() }
          : { holdId: holdData.holdId, couponCode, meta: metaContext() }),
      });
      const linkData = await linkRes.json();
      if (!linkRes.ok) {
        if (flashActive && linkData.code === 'price_changed') throw new Error('Your special offer has expired. Close this and book at the regular price.');
        throw new Error(linkData.error || 'Could not start payment.');
      }

      track('add_payment_info', {
        currency: 'INR',
        value: priceToNumber(displayPrice),
        payment_type: 'razorpay',
        items: [{ item_id: sessionId, item_name: sessionName, item_category: 'session', price: priceToNumber(displayPrice) }],
      });
      // Checkout has begun (Razorpay link created): Meta InitiateCheckout.
      // Brief pause so the Pixel can send; tracking never blocks the redirect.
      const go = () => { window.location.href = linkData.url; };
      if (sessionId === 'clarity' && hasConsent('marketing')) {
        try { trackInitiateCheckout(holdData.holdId, (linkData.quote?.totalPaise ?? priceToNumber(displayPrice) * 100) / 100); } catch { /* ignore */ }
        setTimeout(go, 300);
      } else {
        go();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      setStep('details');
    }
  };

  return (
    <div
      role="dialog" aria-modal="true" aria-label={`Book ${sessionName}`}
      onClick={handleClose}
      style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ position: 'relative', width: '100%', maxWidth: '480px', maxHeight: '86vh', overflowY: 'auto', background: 'var(--surface)', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '16px', padding: '32px', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}
      >
        <button onClick={handleClose} aria-label="Close" style={{ position: 'absolute', top: '14px', right: '14px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '20px', lineHeight: 1, padding: '4px' }}>×</button>

        <div style={{ fontWeight: 900, fontSize: '22px', letterSpacing: '-0.01em', marginBottom: '4px' }}>{sessionName}</div>
        <div style={{ fontSize: '14.5px', color: 'var(--text-muted)', marginBottom: '22px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {promoActive && (
            <span style={{ textDecoration: 'line-through', color: 'var(--text-faint)' }}>{originalPrice}</span>
          )}
          <span>{displayPrice}</span>
          {promoActive && (
            <span style={{ background: 'var(--kore-gradient)', color: '#FFFFFF', fontSize: '10.5px', fontWeight: 800, padding: '3px 8px', borderRadius: '999px' }}>{discountPercent(displayPrice, originalPrice)}% OFF</span>
          )}
        </div>

        {step === 'picker' && (
          <>
            {isFixed ? (
              <div style={{ fontSize: '14px', color: 'var(--text-muted)', padding: '20px 0' }}>Loading…</div>
            ) : (
              <>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '10px' }}>PICK A DAY</div>
                <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '18px' }}>
                  {dates.map((d) => {
                    const isSelected = selectedDate && toDateKey(d) === toDateKey(selectedDate);
                    return (
                      <button
                        key={toDateKey(d)}
                        ref={isSelected ? selectedDateBtnRef : null}
                        type="button"
                        onClick={() => setSelectedDate(d)}
                        style={{
                          flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px',
                          padding: '10px 14px', borderRadius: '10px', cursor: 'pointer',
                          border: isSelected ? '1px solid transparent' : '1px solid rgba(var(--border-rgb),0.16)',
                          background: isSelected ? 'var(--kore-gradient)' : 'transparent',
                          color: isSelected ? '#FFFFFF' : 'var(--text)',
                        }}
                      >
                        <span style={{ fontSize: '11px', letterSpacing: '0.04em' }}>{d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' })}</span>
                        <span style={{ fontSize: '15px', fontWeight: 800 }}>{d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '10px' }}>PICK A TIME (IST)</div>
                {slotsLoading ? (
                  <div style={{ fontSize: '14px', color: 'var(--text-muted)', padding: '20px 0' }}>Loading available times…</div>
                ) : displaySlots.length === 0 ? (
                  <div style={{ fontSize: '14px', color: 'var(--text-muted)', padding: '20px 0' }}>No slots available this day — try another date.</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(84px,1fr))', gap: '8px', marginBottom: '22px' }}>
                    {displaySlots.map(({ time, booked }) => {
                      const isSelected = selectedSlot === time;
                      return (
                        <button
                          key={time}
                          type="button"
                          disabled={booked}
                          onClick={() => setSelectedSlot(time)}
                          title={booked ? 'Already booked' : undefined}
                          style={{
                            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px',
                            padding: '10px 8px', borderRadius: '8px', fontSize: '13.5px', fontWeight: 600, cursor: booked ? 'not-allowed' : 'pointer',
                            border: isSelected ? '1px solid transparent' : '1px solid rgba(var(--border-rgb),0.16)',
                            background: isSelected ? 'var(--kore-gradient)' : booked ? 'rgba(var(--border-rgb),0.06)' : 'transparent',
                            color: isSelected ? '#FFFFFF' : booked ? 'var(--text-faint)' : 'var(--text)',
                            opacity: booked ? 0.6 : 1,
                            textDecoration: booked ? 'line-through' : 'none',
                          }}
                        >
                          {new Date(time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                          {booked && <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.04em', textDecoration: 'none' }}>BOOKED</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {!isFixed && (
              <button
                type="button"
                disabled={!selectedSlot}
                onClick={() => setStep('details')}
                className="btn-accent"
                style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '13px 22px', borderRadius: '8px', cursor: selectedSlot ? 'pointer' : 'default', opacity: selectedSlot ? 1 : 0.5 }}
              >
                Continue
              </button>
            )}
          </>
        )}

        {(step === 'details' || step === 'redirecting') && (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '4px' }}>
              {selectedSlot && new Date(selectedSlot).toLocaleString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
              {!skipPicker && (
                <>{' · '}<button type="button" onClick={() => setStep('picker')} style={{ background: 'none', border: 'none', color: 'var(--kore-orange-text)', cursor: 'pointer', fontSize: '13.5px', padding: 0 }}>change</button></>
              )}
            </div>
            <input
              type="text" required placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)}
              style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' }}
            />
            <input
              type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)}
              style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' }}
            />
            <input
              type="tel" required placeholder="Your phone number" value={phone} onChange={(e) => setPhone(e.target.value)}
              style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' }}
            />
            {flashActive && (
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#22c55e', border: '1px dashed #22c55e', background: 'rgba(34,197,94,0.06)', borderRadius: '10px', padding: '10px 12px' }}>
                Code {flashClaim.code} applied: {formatINR(CLARITY_FLASH_TOTAL_PAISE)}
              </div>
            )}
            {sessionId === 'clarity' && !flashActive && (
              <div>
                <input
                  type="text" placeholder="Coupon code (optional)" value={couponCode}
                  onChange={(e) => { setCouponCode(e.target.value); setCouponAttempted(false); }}
                  style={{
                    width: '100%', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px',
                    border: `1px solid ${clarityPricing?.couponValid ? '#22c55e' : 'rgba(var(--border-rgb),0.2)'}`,
                    background: 'transparent', color: 'var(--text)', textTransform: 'uppercase',
                  }}
                />
                {(clarityPricing?.couponValid || couponAttempted) && couponCode.trim() && (
                  <div style={{ fontSize: '12.5px', marginTop: '5px', color: clarityPricing?.couponValid ? '#22c55e' : 'var(--kore-orange-text)' }}>
                    {clarityPricing?.couponValid
                      ? `Coupon applied — ${clarityPricing.price}${couponCode.trim().toUpperCase() === XMAS_COUPON_CODE ? ' + free e-book by email' : ''}`
                      : 'Invalid coupon code'}
                  </div>
                )}
                {CLARITY_OFFERS.filter((o) => Date.now() < o.endsAt).map((o) => (
                  <div key={o.code} style={{ marginTop: '10px' }}>
                    <OfferCard
                      offer={o}
                      applied={couponCode.trim().toUpperCase() === o.code}
                      onApply={() => { setCouponCode(o.code); setCouponAttempted(false); }}
                      onRemove={() => { setCouponCode(''); setCouponAttempted(false); }}
                    />
                  </div>
                ))}
              </div>
            )}
            <CheckoutConsent kind={sessionId === 'ebook' || sessionId === 'webinar' ? sessionId : 'session'} checked={termsAccepted} onChange={setTermsAccepted} />
            {errorMsg && <div style={{ fontSize: '13px', color: 'var(--kore-orange-text)' }}>{errorMsg}</div>}
            <button
              type="submit" disabled={step === 'redirecting'} className="btn-accent"
              style={{ fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '13px 22px', borderRadius: '8px', cursor: step === 'redirecting' ? 'default' : 'pointer', opacity: step === 'redirecting' ? 0.7 : 1 }}
            >
              {step === 'redirecting' ? 'Taking you to payment…' : 'Continue to payment'}
            </button>
            <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: 0 }}>This slot is held for you for 15 minutes while you complete payment.</p>
          </form>
        )}
      </div>
    </div>
  );
}
