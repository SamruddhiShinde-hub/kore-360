import { useEffect, useState } from 'react';
import { XMAS_COUPON_CODE, XMAS_COUPON_ENDS } from '../data.js';
import { track } from '../lib/analytics.js';

// "Stay a moment" popup on the Clarity Call page, styled like the e-book
// flash offer. After SHOW_AFTER_SECONDS of visible time it offers XMAS50
// (₹500 off ₹1,499 → ₹999 + free e-book). The price itself is decided by
// the server (api/_lib/pricing.js); Claim only pre-fills the code at
// checkout. No countdown: the code genuinely runs till 31 Dec, so a
// 1-minute timer would be false urgency. Shown at most once per browser.
const SEEN_KEY = 'kore360_clarity_offer_seen_v1';
const SHOW_AFTER_SECONDS = 8; // visible time; with page load it opens within 10 s

function seen() {
  try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}
function markSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
}

export default function ClarityOfferPopup({ paused, onClaim }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (seen() || Date.now() >= Date.parse(XMAS_COUPON_ENDS)) return undefined;
    let visibleSeconds = 0;
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      visibleSeconds += 1;
      if (visibleSeconds < SHOW_AFTER_SECONDS) return;
      clearInterval(id);
      markSeen();
      setOpen(true);
      track('view_promotion', { promotion_id: XMAS_COUPON_CODE, promotion_name: 'Clarity Call popup offer' });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  if (!open || paused) return null;

  const close = () => setOpen(false);
  const claim = () => {
    track('select_promotion', { promotion_id: XMAS_COUPON_CODE, promotion_name: 'Clarity Call popup offer' });
    setOpen(false);
    onClaim(XMAS_COUPON_CODE);
  };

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

        <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-faint)', marginBottom: '10px' }}>SPECIAL OFFER</div>
        <div style={{ fontWeight: 900, fontSize: '22px', letterSpacing: '-0.01em', lineHeight: 1.2, marginBottom: '8px' }}>
          ₹500 off your Clarity Call
        </div>
        <p style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)', margin: '0 0 18px' }}>
          Thanks for taking the time to look around. Book your 1:1 with Krish for ₹999 instead of ₹1,499, and get the Behind the Field e-book free by email.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', border: '1px dashed rgba(var(--border-rgb),0.35)', borderRadius: '10px', padding: '12px 14px', marginBottom: '20px' }}>
          <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontWeight: 700, fontSize: '16px', letterSpacing: '0.06em' }}>{XMAS_COUPON_CODE}</span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>Valid till 31 Dec</span>
        </div>

        <button
          type="button" onClick={claim} className="btn-accent"
          style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '14px 22px', borderRadius: '8px', cursor: 'pointer' }}
        >Claim ₹999 offer</button>
        <button
          type="button" onClick={close}
          style={{ display: 'block', margin: '12px auto 0', fontFamily: 'inherit', fontSize: '13px', color: 'var(--text-faint)', background: 'none', border: 'none', cursor: 'pointer', padding: '6px' }}
        >No thanks</button>
      </div>
    </div>
  );
}
