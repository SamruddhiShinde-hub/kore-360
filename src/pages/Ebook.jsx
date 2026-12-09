import { useEffect, useState } from 'react';
import { SESSIONS, discountPercent, EBOOK_REVIEWS } from '../data.js';
import Reveal from '../components/Reveal.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { track, priceToNumber } from '../lib/analytics.js';
import heroMobileImg from '../assets/ebook-hero-mobile-v2.webp';
import CheckoutConsent from '../components/CheckoutConsent.jsx';
import EbookFlashOffer, { FLASH_TOTAL_PAISE, storedClaim, clearStoredClaim } from '../components/EbookFlashOffer.jsx';
import { FLASH_OFFER, formatINR } from '../../api/_lib/pricing.js';

const EBOOK = SESSIONS.find((s) => s.sessionId === 'ebook');
const ACCENT = 'var(--kore-orange-text)';
const labelStyle = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-faint)', marginBottom: '8px' };

export default function Ebook() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('idle'); // idle | redirecting
  const [errorMsg, setErrorMsg] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [flashClaim, setFlashClaim] = useState(() => storedClaim());

  // Drop the special price on screen once its checkout window lapses (the
  // server refuses it after that anyway).
  useEffect(() => {
    if (!flashClaim) return undefined;
    const id = setTimeout(() => { setFlashClaim(null); clearStoredClaim(); }, Math.max(0, flashClaim.expiresAtLocal - Date.now()));
    return () => clearTimeout(id);
  }, [flashClaim]);

  const price = flashClaim ? formatINR(FLASH_TOTAL_PAISE) : EBOOK.price;

  useEffect(() => {
    track('view_item', {
      currency: 'INR',
      value: priceToNumber(EBOOK.price),
      items: [{ item_id: EBOOK.sessionId, item_name: EBOOK.name, item_category: 'session', price: priceToNumber(EBOOK.price) }],
    });
  }, []);

  // Creates the order and goes to Razorpay. `claim` is passed in directly
  // when the offer popup pays straight after a claim (state may not have
  // updated yet). Throws on failure; callers show the message.
  const pay = async (claim) => {
    const orderRes = await fetch('/api/create-ebook-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName: name, userEmail: email, userPhone: phone }),
    });
    const orderData = await orderRes.json();
    if (!orderRes.ok) throw new Error(orderData.error || 'Could not start order.');

    const linkRes = await fetch('/api/create-payment-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(claim
        ? { holdId: orderData.holdId, couponCode: FLASH_OFFER.code, flashClaim: claim.claimToken, expectedTotalPaise: FLASH_TOTAL_PAISE }
        : { holdId: orderData.holdId }),
    });
    const linkData = await linkRes.json();
    if (linkData.code === 'price_changed') {
      setFlashClaim(null);
      clearStoredClaim();
      throw new Error(`Your special offer has expired. The e-book is ${EBOOK.price} — tap the button again to continue.`);
    }
    if (!linkRes.ok) throw new Error(linkData.error || 'Could not start payment.');

    const paid = claim ? formatINR(FLASH_TOTAL_PAISE) : EBOOK.price;
    track('add_payment_info', {
      currency: 'INR',
      value: priceToNumber(paid),
      payment_type: 'razorpay',
      ...(claim ? { coupon: FLASH_OFFER.code } : {}),
      items: [{ item_id: EBOOK.sessionId, item_name: EBOOK.name, item_category: 'session', price: priceToNumber(paid) }],
    });
    setStatus('redirecting');
    window.location.href = linkData.url;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatus('redirecting');
    try {
      await pay(flashClaim);
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      setStatus('idle');
    }
  };

  const d = EBOOK.details;

  return (
    <>
      <EbookFlashOffer
        onClaim={setFlashClaim}
        onPay={pay}
        disabled={Boolean(flashClaim)}
        details={{ name, email, phone, termsAccepted }}
        setDetails={{ setName, setEmail, setPhone, setTermsAccepted }}
      />
      <PageMeta title="Behind the Field — E-book" description={EBOOK.desc} path="/education/ebook" />

      <div className="ebook-hero" style={{ position: 'relative', overflow: 'hidden', height: '50vh', minHeight: '420px', background: '#000000', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        {/* One real photo, never stretched: full-bleed on mobile; on desktop it
            sits at its own proportions on the right, edges faded into a
            background sampled from the photo's night sky. */}
        <img src={heroMobileImg} alt="" aria-hidden="true" className="ebook-hero-img" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', zIndex: 0 }} />
        <div className="ebook-hero-shade" aria-hidden="true" />
        <style>{`.ebook-hero-img{object-position:center 0%}.ebook-hero-shade{position:absolute;inset:0;z-index:0;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,0,0,0) 38%,rgba(0,0,0,0.6) 62%,rgba(0,0,0,0.85) 100%)}@media (max-width:767px){.ebook-hero{height:auto!important;min-height:680px!important}.ebook-hero-content{padding-top:400px!important;padding-bottom:40px!important}}@media (min-width:768px){.ebook-hero{height:max(560px,62vh)!important;background:radial-gradient(ellipse 30% 55% at 50% 42%,rgba(112,121,146,0.9) 0%,rgba(112,121,146,0.45) 45%,rgba(112,121,146,0) 100%),radial-gradient(ellipse 60% 22% at 50% 92%,rgba(60,52,44,0.85) 0%,rgba(60,52,44,0) 100%),linear-gradient(180deg,#4a5064 0%,#4f566b 30%,#3b4050 58%,#262a34 80%,#1a1d25 100%)!important}.ebook-hero-img{left:50%!important;right:auto!important;transform:translateX(-50%);top:var(--ebook-photo-top,128px)!important;bottom:auto!important;height:calc(100% - var(--ebook-photo-top,128px))!important;width:auto!important;aspect-ratio:0.74;object-position:center 64%!important;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 14%,#000 86%,transparent 100%),linear-gradient(180deg,transparent 0,#000 10%,#000 84%,transparent 100%);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent 0,#000 14%,#000 86%,transparent 100%),linear-gradient(180deg,transparent 0,#000 10%,#000 84%,transparent 100%);mask-composite:intersect}.ebook-hero-shade{display:none}.ebook-hero-desc{max-width:min(440px,30vw)!important}.ebook-hero-content h1{max-width:34vw}}`}</style>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.15) 35%, rgba(0,0,0,0.2) 65%, rgba(0,0,0,0.6) 100%)', zIndex: 0 }} />
        <div className="ebook-hero-content" style={{ position: 'relative', zIndex: 1, maxWidth: '1200px', margin: '0 auto', padding: '132px 32px 64px' }}>
          <Reveal>
            <div style={{ fontSize: '13px', letterSpacing: '0.18em', fontWeight: 700, backgroundImage: 'var(--kore-gradient)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', marginBottom: '20px' }}>E-BOOK</div>
            <h1 style={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.02em', lineHeight: 0.95, fontSize: 'clamp(30px,4.6vw,52px)', color: '#FFFFFF', margin: '0 0 18px' }}>
              Behind the Field
            </h1>
            <p className="ebook-hero-desc" style={{ fontSize: '17px', lineHeight: 1.6, color: 'rgba(255,255,255,0.75)', maxWidth: '620px', margin: 0, textAlign: 'justify' }}>{EBOOK.desc}</p>
          </Reveal>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '56px 32px 130px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 380px', gap: '48px', alignItems: 'start' }} className="grid-2col">
        <div>
          <div style={labelStyle}>FORMAT</div>
          <p style={{ fontSize: '15.5px', lineHeight: 1.6, color: 'var(--text)', margin: '0 0 24px' }}>{d.format}</p>

          <div style={labelStyle}>WHO IT'S FOR</div>
          <p style={{ fontSize: '15.5px', lineHeight: 1.6, color: 'var(--text)', margin: '0 0 28px' }}>{d.whoFor}</p>

          <div style={labelStyle}>WHAT'S INSIDE</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {d.includes.map((item) => (
              <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '9px', fontSize: '15px', lineHeight: 1.5, color: 'var(--text)' }}>
                <span style={{ color: ACCENT, fontWeight: 900, flex: 'none' }}>✓</span>{item}
              </li>
            ))}
          </ul>

          <p style={{ fontSize: '14.5px', lineHeight: 1.6, fontStyle: 'italic', color: 'var(--text-muted)', borderLeft: `2px solid ${ACCENT}`, paddingLeft: '14px', margin: 0 }}>{d.outcome}</p>

          <div style={{ ...labelStyle, marginTop: '40px' }}>WHAT READERS SAY</div>
          <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', paddingBottom: '6px' }}>
            {EBOOK_REVIEWS.map((r) => (
              <div key={r.name} style={{ flex: '0 0 280px', border: '1px solid rgba(var(--border-rgb),0.1)', borderRadius: '12px', padding: '16px 18px', background: 'rgba(var(--border-rgb),0.03)' }}>
                {r.rating && (
                  <div aria-label={`${r.rating} out of 5 stars`} style={{ color: ACCENT, fontSize: '14px', letterSpacing: '2px', marginBottom: '8px' }}>
                    {'★'.repeat(r.rating)}<span style={{ color: 'rgba(var(--border-rgb),0.25)' }}>{'★'.repeat(5 - r.rating)}</span>
                  </div>
                )}
                <p style={{ fontSize: '14px', lineHeight: 1.55, color: 'var(--text)', margin: '0 0 10px' }}>&ldquo;{r.quote}&rdquo;</p>
                <div style={{ fontSize: '13px', fontWeight: 800 }}>{r.name}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="desktop-sticky-card" style={{ position: 'sticky', top: '24px' }}>
          <form onSubmit={handleSubmit} style={{ background: 'var(--surface)', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '14px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              {(EBOOK.promoActive || flashClaim) && (
                <span style={{ fontSize: '15px', color: 'var(--text-faint)', textDecoration: 'line-through' }}>{flashClaim ? EBOOK.price : EBOOK.originalPrice}</span>
              )}
              <span style={{ fontWeight: 900, fontSize: '28px' }}>{price}</span>
              {(EBOOK.promoActive || flashClaim) && (
                <span style={{ background: 'var(--kore-gradient)', color: '#FFFFFF', fontSize: '12px', fontWeight: 800, letterSpacing: '0.02em', padding: '4px 10px', borderRadius: '999px' }}>{discountPercent(price, flashClaim ? EBOOK.price : EBOOK.originalPrice)}% OFF</span>
              )}
            </div>
            {flashClaim && (
              <div style={{ fontSize: '13px', lineHeight: 1.5, color: 'var(--text-muted)', marginTop: '-6px' }}>
                Code <strong style={{ color: 'var(--text)' }}>{flashClaim.code}</strong> applied. Complete payment within {FLASH_OFFER.payMinutes} minutes to keep this price.
              </div>
            )}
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

            <CheckoutConsent kind="ebook" checked={termsAccepted} onChange={setTermsAccepted} />

            <button
              type="submit" disabled={status === 'redirecting'} className="btn-accent mobile-inline-cta"
              style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '14px 22px', borderRadius: '8px', cursor: status === 'redirecting' ? 'default' : 'pointer', opacity: status === 'redirecting' ? 0.7 : 1 }}
            >
              {status === 'redirecting' ? 'Taking you to payment…' : `${EBOOK.cta} — ${price}`}
            </button>

            <div className="sticky-cta-mobile">
              {errorMsg && <div style={{ fontSize: '13px', color: 'var(--kore-orange-text)', marginBottom: '8px' }}>{errorMsg}</div>}
              <button
                type="submit" disabled={status === 'redirecting'} className="btn-accent"
                style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '14px 22px', borderRadius: '8px', cursor: status === 'redirecting' ? 'default' : 'pointer', opacity: status === 'redirecting' ? 0.7 : 1 }}
              >
                {status === 'redirecting' ? 'Taking you to payment…' : `${EBOOK.cta} — ${price}`}
              </button>
            </div>

            <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: 0 }}>Your reading link is emailed to this address once payment is confirmed.</p>
          </form>
        </div>
      </div>
    </>
  );
}
