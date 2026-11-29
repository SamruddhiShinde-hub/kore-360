import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { track } from '../lib/analytics.js';
import { useQuote, formatINR, formatOfferEnd } from '../lib/quote.js';
import CheckoutConsent from './CheckoutConsent.jsx';
import { trackInitiateCheckout, metaClickIds } from '../lib/metaPixel.js';
import { hasConsent } from '../lib/consent.js';
import '../booking.css';

// ============================================================
//  Booking details dialog — the step between "picked a time" and Razorpay.
//
//  Price: one quote (src/lib/quote.js → api/_lib/pricing.js), confirmed by
//  /api/checkout?action=quote before anything says "applied". create-payment-link charges
//  the same quote and refuses (price_changed) if it no longer matches what
//  this dialog showed, in which case we show the new amount and wait for a
//  fresh "Pay" click.
//
//  Hold: starts when the buyer presses Pay (create-hold), not on slot pick.
//  The Razorpay link it opens expires ~15 min later. Retries release the
//  buyer's previous hold (replaceHoldId) so it never blocks their own retry.
// ============================================================

// Typed details survive closing/reopening the dialog and a "that time was
// taken" bounce back to the picker. In memory only — gone on reload.
// Only a code the buyer successfully applied is kept (for this in-progress
// checkout); nothing is ever pre-filled or applied on their behalf.
const draft = { name: '', email: '', phone: '', appliedCode: '' };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{7,15}$/;

function validate({ name, email, phone }) {
  const e = {};
  if (!name.trim()) e.name = 'Enter your name.';
  if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email, e.g. name@gmail.com.';
  if (!PHONE_RE.test(phone.replace(/[\s()-]/g, ''))) e.phone = 'Enter a phone number with 7–15 digits, e.g. +91 98765 43210.';
  return e;
}

function slotLabel(iso) {
  return new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
}

const CODE_MESSAGES = {
  invalid: 'That code isn\'t valid. Check the spelling and try again.',
  expired: 'That code has expired. The regular price applies.',
  not_started: 'That code isn\'t active yet.',
  not_eligible: 'That code doesn\'t apply to this session.',
};

const DURATION = { clarity: '30 min', webinar: '60 min' };

// What the server needs to send the same Purchase via Conversions API:
// whether this buyer allowed marketing tracking, plus Meta's browser IDs.
function metaContext() {
  if (!hasConsent('marketing')) return { consent: false };
  return { consent: true, ...metaClickIds(), url: window.location.href.split('#')[0] };
}

export default function BookingModal({ sessionId, sessionName, initialSlot, onClose, onSlotUnavailable, returnFocusSelector }) {
  const titleId = useId();
  const [name, setName] = useState(draft.name);
  const [email, setEmail] = useState(draft.email);
  const [phone, setPhone] = useState(draft.phone);
  const [codeInput, setCodeInput] = useState(draft.appliedCode); // starts empty on a fresh order
  const [appliedCode, setAppliedCode] = useState(draft.appliedCode);
  const [codeMsg, setCodeMsg] = useState(null); // { kind: 'ok'|'err'|'info', text }
  const [applying, setApplying] = useState(false);
  const [glint, setGlint] = useState(false);
  const applyingRef = useRef(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null); // { kind: 'error'|'price', text }
  // Server's newer quote after a price_changed refusal; the next Pay click
  // (now labelled with this amount) is the buyer's fresh confirmation.
  const [priceOverride, setPriceOverride] = useState(null);

  const live = useQuote(sessionId, appliedCode);
  const quote = priceOverride || live.quote;
  const verified = priceOverride ? true : live.verified;
  const quoteError = live.error;
  const dialogRef = useRef(null);
  const noticeRef = useRef(null);
  const firstFieldRef = useRef(null);
  const openerRef = useRef(typeof document !== 'undefined' ? document.activeElement : null);
  const inFlight = useRef(false);
  const navigating = useRef(false);
  const holdRef = useRef(null); // { holdId, createdAt }

  // Keep the draft in sync so a close/reopen keeps what was typed.
  useEffect(() => { Object.assign(draft, { name, email, phone, appliedCode }); }, [name, email, phone, appliedCode]);

  const errors = validate({ name, email, phone });
  const showErr = (f) => touched[f] && errors[f];
  const total = quote.totalPaise;
  const payLabel = `Pay ${formatINR(total)}`;

  const openedOnce = useRef(false);
  useEffect(() => {
    if (!openedOnce.current) {
      openedOnce.current = true;
      track('booking_details_opened', { item_id: sessionId, value: total / 100, currency: 'INR' });
    }
    firstFieldRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      // Return focus to whatever opened the dialog.
      let el = openerRef.current;
      if (!el || el === document.body || !document.contains(el)) el = returnFocusSelector ? document.querySelector(returnFocusSelector) : null;
      if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Manual redemption: the code only counts after the server confirms it.
  // Analytics never receive the raw typed text, only the outcome (and the
  // code name when it's a known valid one).
  const applyCode = async () => {
    const c = codeInput.trim().toUpperCase();
    if (applyingRef.current || appliedCode) return; // duplicate-tap guard
    if (!c) { setCodeMsg({ kind: 'err', text: 'Enter a code first.' }); return; }
    applyingRef.current = true;
    setApplying(true);
    setCodeMsg({ kind: 'info', text: 'Checking code…' });
    track('coupon_submitted', { item_id: sessionId });
    try {
      const r = await fetch(`/api/checkout?action=quote&product=${encodeURIComponent(sessionId)}&code=${encodeURIComponent(c)}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const { quote: q } = await r.json();
      if (q.typedStatus === 'valid') {
        setPriceOverride(null);
        setAppliedCode(q.appliedCode);
        setCodeInput(q.appliedCode);
        setCodeMsg({ kind: 'ok', text: `${q.appliedCode} applied. You save ${formatINR(q.discountPaise)}. New total ${formatINR(q.totalPaise)}.` });
        setGlint(true);
        track('coupon_success', { item_id: sessionId, coupon: q.appliedCode, value: q.totalPaise / 100 });
      } else {
        setCodeMsg({ kind: 'err', text: CODE_MESSAGES[q.typedStatus] || CODE_MESSAGES.invalid });
        track('coupon_failure', { item_id: sessionId, coupon_status: q.typedStatus });
      }
    } catch {
      setCodeMsg({ kind: 'err', text: 'We couldn\'t check that code. Check your connection and press Apply again.' });
      track('coupon_failure', { item_id: sessionId, coupon_status: 'network' });
    } finally {
      applyingRef.current = false;
      setApplying(false);
    }
  };

  const removeCode = () => {
    setPriceOverride(null);
    setAppliedCode('');
    setCodeInput('');
    setGlint(false);
    setCodeMsg({ kind: 'info', text: `Code removed. Your total is the regular price, ${formatINR(quote.regularPaise)}.` });
    track('coupon_removed', { item_id: sessionId });
  };

  // Escape closes; Tab stays inside the dialog.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const f = dialogRef.current.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [notice]);

  // Phones: keep the focused field visible above the on-screen keyboard.
  const keepVisible = (e) => {
    const el = e.target;
    setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250);
  };

  async function post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let data = {};
    try { data = await r.json(); } catch { /* non-JSON error page */ }
    return { ok: r.ok, status: r.status, data };
  }

  async function takeHold() {
    const prev = holdRef.current?.holdId;
    const r = await post('/api/create-hold', { sessionId, slotStart: initialSlot, userName: name.trim(), userEmail: email.trim(), userPhone: phone.trim(), replaceHoldId: prev });
    if (!r.ok) return r;
    holdRef.current = { holdId: r.data.holdId, createdAt: Date.now() };
    return r;
  }

  const fail = (category, text) => {
    track('checkout_error', { item_id: sessionId, error_category: category });
    setNotice({ kind: 'error', text });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return; // duplicate-submit guard
    setTouched({ name: true, email: true, phone: true });
    const errs = validate({ name, email, phone });
    if (Object.keys(errs).length) {
      const firstBad = ['name', 'email', 'phone'].find((f) => errs[f]);
      dialogRef.current?.querySelector(`[name="${firstBad}"]`)?.focus();
      return;
    }
    if (!termsAccepted) {
      setNotice({ kind: 'error', text: 'Please tick the box to agree to the Terms and acknowledge the Refund Policy.' });
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    setNotice(null);
    track('begin_checkout', {
      currency: 'INR', value: total / 100, coupon: quote.appliedCode || '',
      items: [{ item_id: sessionId, item_name: sessionName, item_category: 'session', price: total / 100, discount: quote.discountPaise / 100 }],
    });

    try {
      // Reuse a fresh hold; otherwise take one (releasing our previous one).
      const fresh = holdRef.current && Date.now() - holdRef.current.createdAt < 60 * 1000;
      if (!fresh) {
        const h = await takeHold();
        if (!h.ok) {
          if (h.data.code === 'slot_unavailable') {
            track('checkout_error', { item_id: sessionId, error_category: 'slot_unavailable' });
            onSlotUnavailable?.(h.data.error);
            return;
          }
          fail('hold_failed', h.data.error || 'We couldn\'t hold that time. Nothing was charged — please try again.');
          return;
        }
      }

      let link = await post('/api/create-payment-link', { holdId: holdRef.current.holdId, couponCode: appliedCode, expectedTotalPaise: total, meta: metaContext() });
      if (!link.ok && (link.data.code === 'hold_stale' || link.data.code === 'hold_expired')) {
        const h = await takeHold();
        if (!h.ok) {
          if (h.data.code === 'slot_unavailable') { onSlotUnavailable?.(h.data.error); return; }
          fail('hold_failed', h.data.error || 'We couldn\'t hold that time. Nothing was charged — please try again.');
          return;
        }
        link = await post('/api/create-payment-link', { holdId: holdRef.current.holdId, couponCode: appliedCode, expectedTotalPaise: total, meta: metaContext() });
      }

      if (!link.ok && link.data.code === 'price_changed') {
        const nq = link.data.quote;
        track('checkout_error', { item_id: sessionId, error_category: 'price_changed' });
        setPriceOverride(nq);
        setNotice({
          kind: 'price',
          text: `The price is now ${formatINR(nq.totalPaise)}${quote.appliedCode && !nq.appliedCode ? ` because ${quote.appliedCode} has ended` : ''}. Your details and time are kept. Press "Pay ${formatINR(nq.totalPaise)}" to continue, or close this window.`,
        });
        return;
      }
      if (!link.ok) {
        fail(link.data.code || 'server_error', link.data.error || 'Could not start payment. Nothing was charged — please try again.');
        return;
      }

      track('add_payment_info', {
        currency: 'INR', value: link.data.quote.totalPaise / 100, payment_type: 'razorpay', coupon: link.data.quote.appliedCode || '',
        items: [{ item_id: sessionId, item_name: sessionName, item_category: 'session', price: link.data.quote.totalPaise / 100 }],
      });
      navigating.current = true;
      // Checkout has begun (Razorpay link created): Meta InitiateCheckout.
      // Give the Pixel a brief moment to send before leaving the page; a
      // tracking failure never blocks the redirect.
      const go = () => { window.location.href = link.data.url; };
      if (sessionId === 'clarity' && hasConsent('marketing')) {
        try { trackInitiateCheckout(holdRef.current.holdId, link.data.quote.totalPaise / 100); } catch { /* ignore */ }
        setTimeout(go, 300);
      } else {
        go();
      }
      return; // stay "submitting" while the browser navigates
    } catch {
      fail('network', 'Connection problem. Nothing was charged — check your connection and try again.');
    } finally {
      // Navigation away leaves this unreached in practice; on any early
      // return the form is usable again.
      if (!navigating.current) { inFlight.current = false; setSubmitting(false); }
    }
  };

  // Back from Razorpay via the browser's Back button (bfcache restore).
  useEffect(() => {
    const onShow = (e) => { if (e.persisted) { navigating.current = false; inFlight.current = false; setSubmitting(false); } };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const payDisabled = submitting || !verified;

  return (
    <div className="bk-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}>
      <div ref={dialogRef} className="bk-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="bk-close" onClick={onClose} disabled={submitting} aria-label="Close and keep my details">×</button>
        <h2 id={titleId} className="bk-title">Confirm your {sessionName}</h2>

        <dl className="bk-summary">
          <div className="bk-row"><dt>When</dt><dd>{slotLabel(initialSlot)} <span className="bk-muted">IST</span></dd></div>
          <div className="bk-row"><dt>Length</dt><dd>{DURATION[sessionId] || '—'} · Google Meet</dd></div>
          <div className="bk-row bk-sep"><dt>Regular price</dt><dd>{formatINR(quote.regularPaise)}</dd></div>
          {sessionId === 'clarity' && (
            <div className="bk-coupon">
              <label htmlFor="bk-code" className="bk-coupon-label">Have a code?</label>
              <div className="bk-coupon-row">
                <input id="bk-code" name="code" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                  value={codeInput} readOnly={Boolean(appliedCode)} onFocus={keepVisible}
                  onChange={(e) => { setCodeInput(e.target.value); if (codeMsg?.kind === 'err') setCodeMsg(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!appliedCode) applyCode(); } }}
                  aria-describedby="bk-code-msg" />
                {appliedCode
                  ? <button type="button" className="bk-coupon-btn is-remove" onClick={removeCode}>Remove</button>
                  : <button type="button" className="bk-coupon-btn" onClick={applyCode} disabled={applying}>{applying ? 'Checking…' : 'Apply'}</button>}
                {glint && <span className="bk-glint" aria-hidden="true" onAnimationEnd={() => setGlint(false)}>✦</span>}
              </div>
              <p id="bk-code-msg" className={`bk-coupon-msg${codeMsg ? ` is-${codeMsg.kind}` : ''}`} role="status" aria-live="polite">{codeMsg?.text || 'One code per booking. Codes don\'t combine.'}</p>
            </div>
          )}
          {quote.discountPaise > 0 && (
            <div className="bk-row"><dt>{quote.appliedCode} applied</dt><dd>−{formatINR(quote.discountPaise)}</dd></div>
          )}
          <div className="bk-row bk-total"><dt>Total</dt><dd>{formatINR(total)}</dd></div>
          <p className="bk-status">
            {!verified && !quoteError && 'Confirming the price…'}
            {!verified && quoteError && 'We couldn\'t confirm the price. Check your connection and try again.'}
          </p>
        </dl>

        <form onSubmit={handleSubmit} noValidate className="bk-form">
          <div className="bk-field">
            <label htmlFor="bk-name">Name</label>
            <input ref={firstFieldRef} id="bk-name" name="name" type="text" autoComplete="name" value={name}
              onChange={(e) => setName(e.target.value)} onBlur={(e) => { if (e.target.value) setTouched((t) => ({ ...t, name: true })); }} onFocus={keepVisible}
              aria-invalid={Boolean(showErr('name'))} aria-describedby={showErr('name') ? 'bk-name-err' : undefined} />
            {showErr('name') && <p id="bk-name-err" className="bk-err">{errors.name}</p>}
          </div>
          <div className="bk-field">
            <label htmlFor="bk-email">Email</label>
            <input id="bk-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} value={email}
              onChange={(e) => setEmail(e.target.value)} onBlur={(e) => { if (e.target.value) setTouched((t) => ({ ...t, email: true })); }} onFocus={keepVisible}
              aria-invalid={Boolean(showErr('email'))} aria-describedby={`bk-email-hint${showErr('email') ? ' bk-email-err' : ''}`} />
            <p id="bk-email-hint" className="bk-hint">Your Razorpay receipt and the Google Meet calendar invite both go to this address.</p>
            {showErr('email') && <p id="bk-email-err" className="bk-err">{errors.email}</p>}
          </div>
          <div className="bk-field">
            <label htmlFor="bk-phone">Phone</label>
            <input id="bk-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone}
              onChange={(e) => setPhone(e.target.value)} onBlur={(e) => { if (e.target.value) setTouched((t) => ({ ...t, phone: true })); }} onFocus={keepVisible}
              aria-invalid={Boolean(showErr('phone'))} aria-describedby={showErr('phone') ? 'bk-phone-err' : undefined} />
            {showErr('phone') && <p id="bk-phone-err" className="bk-err">{errors.phone}</p>}
          </div>

          <CheckoutConsent kind={sessionId === 'ebook' ? 'ebook' : 'session'} checked={termsAccepted} onChange={setTermsAccepted} />

          <div ref={noticeRef} role={notice ? 'alert' : undefined} className={notice ? `bk-notice bk-notice--${notice.kind}` : undefined}>
            {notice?.text}
          </div>

          <button type="submit" className="bk-pay" disabled={payDisabled}>
            {submitting ? 'Opening secure payment…' : payLabel}
          </button>
          <p className="bk-fine">
            We hold this time for about 15 minutes once you continue to Razorpay. Questions about{' '}
            <Link to="/education/faq#payment-problems" target="_blank" rel="noopener">payment</Link>,{' '}
            <Link to="/education/faq#missing-invite" target="_blank" rel="noopener">your invite</Link> or{' '}
            <Link to="/education/faq#rescheduling" target="_blank" rel="noopener">rescheduling</Link>?
          </p>
        </form>
      </div>
    </div>
  );
}
