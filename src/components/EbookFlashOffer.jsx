import { useEffect, useRef, useState } from 'react';
import { FLASH_OFFER, PRODUCTS, quote, formatINR } from '../../api/_lib/pricing.js';
import { track } from '../lib/analytics.js';
import CheckoutConsent from './CheckoutConsent.jsx';

// Timed ₹99 offer on the e-book page. After FLASH_OFFER.showAfterSeconds
// of visible time, the server issues a signed offer that expires
// claimSeconds later; the countdown here is only a display of that server
// deadline. Claim is checked server-side, so a late click is refused no
// matter what happens in the browser. Shown at most once per browser.
const SEEN_KEY = 'kore360_ebook_flash_seen_v1';

export const FLASH_TOTAL_PAISE = quote({ productId: FLASH_OFFER.productId, code: FLASH_OFFER.code, claimVerified: true }).totalPaise;
const offerPrice = formatINR(FLASH_TOTAL_PAISE);
const regularPrice = formatINR(PRODUCTS.ebook.regularPaise);

function seen() {
  try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}
function markSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
}

// The claim lives only in this page's memory, never in browser storage: it
// survives moving between pages of the site, but closing the site or browser
// (or a "reopen closed tab", which looks the same as a refresh) ends it.
let liveClaim = null;
export function storedClaim() {
  return liveClaim && liveClaim.expiresAtLocal > Date.now() ? liveClaim : null;
}
export function clearStoredClaim() { liveClaim = null; }

const inputStyle = { fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' };

function detailsComplete({ name, email, phone, termsAccepted }) {
  return Boolean(name.trim()) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    && /^\+?[0-9]{7,15}$/.test(phone.replace(/[\s-]/g, '')) && termsAccepted;
}

// After a successful claim the buyer goes straight to Razorpay: at once if
// the page form is already filled, otherwise via a short details step here
// with the same countdown still running: one minute covers everything.
export default function EbookFlashOffer({ onClaim, onPay, disabled, details, setDetails }) {
  const [offer, setOffer] = useState(null); // { offerToken, code, deadline }
  const [left, setLeft] = useState(FLASH_OFFER.claimSeconds);
  const [state, setState] = useState('hidden'); // hidden | open | claiming | expired | details | paying
  const [claimed, setClaimed] = useState(null);
  const [error, setError] = useState('');
  const fetched = useRef(false);

  // Count visible time on the page; fetch the offer once it reaches the mark.
  useEffect(() => {
    if (disabled || seen()) return undefined;
    const fast = import.meta.env.DEV && new URLSearchParams(window.location.search).has('flash');
    const target = fast ? 3 : FLASH_OFFER.showAfterSeconds;
    let visibleSeconds = 0;
    const id = setInterval(async () => {
      if (document.visibilityState !== 'visible' || fetched.current) return;
      visibleSeconds += 1;
      if (visibleSeconds < target) return;
      fetched.current = true;
      clearInterval(id);
      try {
        const res = await fetch('/api/checkout?action=flash-offer', { method: 'POST' });
        const data = await res.json();
        if (!res.ok) return;
        // Server deadline translated onto this device's monotonic clock, so
        // the countdown is right even if the device clock is wrong.
        const deadline = performance.now() + (data.expiresAt - data.serverTime);
        markSeen();
        setOffer({ offerToken: data.offerToken, code: data.code, deadline });
        setState('open');
        track('view_promotion', { promotion_id: FLASH_OFFER.code, promotion_name: 'E-book 1-minute offer' });
      } catch { /* offline: just don't show it */ }
    }, 1000);
    return () => clearInterval(id);
  }, [disabled]);

  // A page brought back whole from the browser's back/forward cache would
  // still hold the discount in memory, so start it fresh.
  useEffect(() => {
    const onShow = (e) => { if (e.persisted && (offer || liveClaim)) window.location.reload(); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, [offer]);

  // Countdown.
  useEffect(() => {
    if (!offer || !['open', 'claiming', 'details'].includes(state)) return undefined;
    const tick = () => {
      const s = Math.max(0, Math.ceil((offer.deadline - performance.now()) / 1000));
      setLeft(s);
      if (s === 0 && state !== 'claiming') { clearStoredClaim(); setState('expired'); }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [offer, state]);

  const close = () => { if (state !== 'paying') setState('hidden'); };

  const claim = async () => {
    if (state !== 'open' || left <= 0) return;
    setState('claiming');
    setError('');
    try {
      const res = await fetch('/api/checkout?action=flash-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerToken: offer.offerToken }),
      });
      const data = await res.json();
      if (res.status === 410) { setState('expired'); return; }
      if (!res.ok) throw new Error(data.error || 'Could not apply the offer.');
      const c = {
        claimToken: data.claimToken,
        code: data.code,
        expiresAtLocal: Date.now() + (data.expiresAt - data.serverTime),
      };
      liveClaim = c;
      track('select_promotion', { promotion_id: FLASH_OFFER.code, promotion_name: 'E-book 1-minute offer' });
      onClaim(c);
      setClaimed(c);
      if (detailsComplete(details)) await pay(c);
      else setState('details');
    } catch (err) {
      setError(err.message);
      setState('open');
    }
  };

  const pay = async (c) => {
    setState('paying');
    setError('');
    try {
      await onPay(c); // navigates away on success
    } catch (err) {
      setError(err.message || 'Could not start payment. Please try again.');
      setState('details');
    }
  };

  const submitDetails = (e) => {
    e.preventDefault();
    pay(claimed);
  };

  if (state === 'hidden' || !offer) return null;

  const expired = state === 'expired';
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const pct = (left / FLASH_OFFER.claimSeconds) * 100;

  return (
    <div
      onClick={close}
      data-lenis-prevent
      style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
    >
      <div
        role="dialog" aria-modal="true" aria-label="Special e-book offer"
        onClick={(e) => e.stopPropagation()}
        style={{ position: 'relative', width: '100%', maxWidth: '400px', maxHeight: 'calc(100dvh - 40px)', overflowY: 'auto', boxSizing: 'border-box', background: 'var(--surface)', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '16px', padding: '30px 28px 26px', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}
      >
        <button
          onClick={close} type="button" aria-label="Close"
          style={{ position: 'absolute', top: '8px', right: '8px', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '24px', lineHeight: 1, padding: 0 }}
        >×</button>

        {state === 'details' || state === 'paying' ? (
          <>
            <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-faint)', marginBottom: '10px' }}>OFFER CLAIMED · {claimed?.code}</div>
            <div style={{ fontWeight: 900, fontSize: '22px', letterSpacing: '-0.01em', lineHeight: 1.2, marginBottom: '8px' }}>Your price: {offerPrice}</div>
            <p style={{ fontSize: '14px', lineHeight: 1.55, color: 'var(--text-muted)', margin: '0 0 16px' }}>
              Where should we send your reading link? Tap Pay before the timer ends. Closing or refreshing this page ends the offer.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ flex: 1, height: '3px', background: 'rgba(var(--border-rgb),0.12)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: 'var(--kore-gradient)', transition: 'width 0.25s linear' }} />
              </div>
              <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 800, fontSize: '15px', color: left <= 10 ? 'var(--kore-orange-text)' : 'var(--text)' }}>{mm}</span>
            </div>
            <form onSubmit={submitDetails} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input type="text" required placeholder="Your name" autoComplete="name" value={details.name} onChange={(e) => setDetails.setName(e.target.value)} style={inputStyle} />
              <input type="email" required placeholder="Your email" autoComplete="email" value={details.email} onChange={(e) => setDetails.setEmail(e.target.value)} style={inputStyle} />
              <input type="tel" required placeholder="Your phone number" autoComplete="tel" value={details.phone} onChange={(e) => setDetails.setPhone(e.target.value)} style={inputStyle} />
              <CheckoutConsent kind="ebook" checked={details.termsAccepted} onChange={setDetails.setTermsAccepted} />
              {error && <div style={{ fontSize: '13px', color: 'var(--kore-orange-text)' }}>{error}</div>}
              <button
                type="submit" disabled={state === 'paying'} className="btn-accent"
                style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '14px 22px', borderRadius: '8px', cursor: state === 'paying' ? 'default' : 'pointer', opacity: state === 'paying' ? 0.7 : 1 }}
              >{state === 'paying' ? 'Taking you to payment…' : `Pay ${offerPrice}`}</button>
            </form>
          </>
        ) : expired ? (
          <>
            <div style={{ fontWeight: 900, fontSize: '21px', letterSpacing: '-0.01em', marginBottom: '8px' }}>This offer has expired</div>
            <p style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)', margin: '0 0 20px' }}>
              The special price was valid for one minute only. The e-book is still available at {regularPrice}.
            </p>
            <button
              type="button" onClick={close}
              style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: 'var(--text)', background: 'transparent', border: '1px solid rgba(var(--border-rgb),0.25)', padding: '13px 22px', borderRadius: '8px', cursor: 'pointer' }}
            >Close</button>
          </>
        ) : (
          <>
            <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-faint)', marginBottom: '10px' }}>SPECIAL OFFER</div>
            <div style={{ fontWeight: 900, fontSize: '22px', letterSpacing: '-0.01em', lineHeight: 1.2, marginBottom: '8px' }}>
              Get the e-book for {offerPrice}
            </div>
            <p style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)', margin: '0 0 18px' }}>
              Thanks for taking the time to look around. Here's a code for {offerPrice} instead of {regularPrice}. Claim it and go to payment within 1 minute.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', border: '1px dashed rgba(var(--border-rgb),0.35)', borderRadius: '10px', padding: '12px 14px', marginBottom: '14px' }}>
              <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontWeight: 700, fontSize: '16px', letterSpacing: '0.06em' }}>{offer.code}</span>
              <span aria-live="polite" style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 800, fontSize: '16px', color: left <= 10 ? 'var(--kore-orange-text)' : 'var(--text)' }}>{mm}</span>
            </div>
            <div style={{ height: '3px', background: 'rgba(var(--border-rgb),0.12)', borderRadius: '2px', overflow: 'hidden', marginBottom: '20px' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: 'var(--kore-gradient)', transition: 'width 0.25s linear' }} />
            </div>

            {error && <div style={{ fontSize: '13px', color: 'var(--kore-orange-text)', marginBottom: '10px' }}>{error}</div>}
            <button
              type="button" onClick={claim} disabled={state === 'claiming'} className="btn-accent"
              style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '14px 22px', borderRadius: '8px', cursor: state === 'claiming' ? 'default' : 'pointer', opacity: state === 'claiming' ? 0.7 : 1 }}
            >{state === 'claiming' ? 'Claiming…' : `Claim ${offerPrice} offer`}</button>
            <button
              type="button" onClick={close}
              style={{ display: 'block', margin: '12px auto 0', fontFamily: 'inherit', fontSize: '13px', color: 'var(--text-faint)', background: 'none', border: 'none', cursor: 'pointer', padding: '6px' }}
            >No thanks</button>
          </>
        )}
      </div>
    </div>
  );
}
