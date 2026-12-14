import { useEffect, useRef, useState } from 'react';
import { CLARITY_FLASH_OFFER as OFFER, PRODUCTS, quote, formatINR } from '../../api/_lib/pricing.js';
import { track } from '../lib/analytics.js';

// Timed offer on the Clarity Call page, the twin of the e-book flash offer
// (EbookFlashOffer.jsx). After OFFER.showAfterSeconds of visible time the
// server issues a signed offer with a unique code, claimable for
// OFFER.claimSeconds. A claim then gives the buyer OFFER.payWithinSeconds to
// pick a time and reach payment. All deadlines are the server's; the
// countdowns here only display them. Shown once per visit (browser tab
// session), so every new visit to the page gets it within 10 seconds.
const SEEN_KEY = 'kore360_clarity_flash_seen_v2';

export const CLARITY_FLASH_TOTAL_PAISE = quote({ productId: 'clarity', code: OFFER.code, claimVerified: true }).totalPaise;
const offerPrice = formatINR(CLARITY_FLASH_TOTAL_PAISE);
const regularPrice = formatINR(PRODUCTS.clarity.regularPaise);
const offOff = formatINR(PRODUCTS.clarity.regularPaise - CLARITY_FLASH_TOTAL_PAISE);
const payMinutes = Math.round(OFFER.payWithinSeconds / 60);

function seen() {
  try { return sessionStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}
function markSeen() {
  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
}

export default function ClarityOfferPopup({ paused, disabled, onClaim }) {
  const [offer, setOffer] = useState(null); // { offerToken, code, deadline }
  const [left, setLeft] = useState(OFFER.claimSeconds);
  const [state, setState] = useState('hidden'); // hidden | open | claiming | expired
  const [error, setError] = useState('');
  const fetched = useRef(false);

  useEffect(() => {
    if (disabled || seen()) return undefined;
    const fast = import.meta.env.DEV && new URLSearchParams(window.location.search).has('flash');
    const target = fast ? 3 : OFFER.showAfterSeconds;
    let visibleSeconds = 0;
    const id = setInterval(async () => {
      if (document.visibilityState !== 'visible' || fetched.current) return;
      visibleSeconds += 1;
      if (visibleSeconds < target) return;
      fetched.current = true;
      clearInterval(id);
      try {
        const res = await fetch('/api/checkout?action=flash-offer&product=clarity', { method: 'POST' });
        const data = await res.json();
        if (!res.ok) return;
        const deadline = performance.now() + (data.expiresAt - data.serverTime);
        markSeen();
        setOffer({ offerToken: data.offerToken, code: data.code, deadline });
        setState('open');
        track('view_promotion', { promotion_id: OFFER.code, promotion_name: 'Clarity Call 1-minute offer' });
      } catch { /* offline: just don't show it */ }
    }, 1000);
    return () => clearInterval(id);
  }, [disabled]);

  useEffect(() => {
    if (!offer || !['open', 'claiming'].includes(state)) return undefined;
    const tick = () => {
      const s = Math.max(0, Math.ceil((offer.deadline - performance.now()) / 1000));
      setLeft(s);
      if (s === 0 && state !== 'claiming') setState('expired');
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [offer, state]);

  const close = () => setState('hidden');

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
      track('select_promotion', { promotion_id: OFFER.code, promotion_name: 'Clarity Call 1-minute offer' });
      onClaim({
        claimToken: data.claimToken,
        code: data.code,
        deadline: performance.now() + (data.expiresAt - data.serverTime),
      });
      setState('hidden');
    } catch (err) {
      setError(err.message);
      setState('open');
    }
  };

  if (state === 'hidden' || !offer || (paused && state !== 'claiming')) return null;

  const expired = state === 'expired';
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const pct = (left / OFFER.claimSeconds) * 100;

  return (
    <div
      onClick={close}
      data-lenis-prevent
      style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
    >
      <div
        role="dialog" aria-modal="true" aria-label="Special Clarity Call offer"
        onClick={(e) => e.stopPropagation()}
        style={{ position: 'relative', width: '100%', maxWidth: '400px', maxHeight: 'calc(100dvh - 40px)', overflowY: 'auto', boxSizing: 'border-box', background: 'var(--surface)', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '16px', padding: '30px 28px 26px', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}
      >
        <button
          onClick={close} type="button" aria-label="Close"
          style={{ position: 'absolute', top: '8px', right: '8px', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '24px', lineHeight: 1, padding: 0 }}
        >×</button>

        {expired ? (
          <>
            <div style={{ fontWeight: 900, fontSize: '21px', letterSpacing: '-0.01em', marginBottom: '8px' }}>This offer has expired</div>
            <p style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)', margin: '0 0 20px' }}>
              The special price was valid for one minute only. The Clarity Call is still available at {regularPrice}.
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
              {offOff} off your Clarity Call
            </div>
            <p style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)', margin: '0 0 18px' }}>
              Thanks for taking the time to look around. Here's a code for {offerPrice} instead of {regularPrice}. Claim it within 1 minute, then book your time within {payMinutes} minutes.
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
