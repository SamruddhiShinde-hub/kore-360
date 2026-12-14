import { useEffect, useState } from 'react';
import { SESSIONS, IMAGES, LINKS, getClarityPricing, discountPercent, TESTIMONIALS, WRITTEN_TESTIMONIALS } from '../data.js';
import Reveal from '../components/Reveal.jsx';
import PageMeta from '../components/PageMeta.jsx';
import BookingModal from '../components/BookingModal.jsx';
import SlotPicker from '../components/SlotPicker.jsx';
import { track, priceToNumber } from '../lib/analytics.js';
import { trackClarityViewContent } from '../lib/metaPixel.js';
import { useLocation } from 'react-router-dom';
import ClarityOfferPopup, { CLARITY_FLASH_TOTAL_PAISE } from '../components/ClarityOfferPopup.jsx';
import { formatINR } from '../../api/_lib/pricing.js';

const CLARITY = SESSIONS.find((s) => s.sessionId === 'clarity');
const ACCENT = 'var(--kore-orange-text)';

const REVIEW_TAGS = [
  { label: 'Value for money', count: 3 },
  { label: 'Great guidance', count: 3 },
  { label: 'Helpful', count: 2 },
  { label: 'Informative', count: 1 },
];

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" />
    </svg>
  );
}
function VideoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3" />
    </svg>
  );
}
function StarIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7-5.4-4.7 7.1-.6z" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5l6.8 3.9M15.4 6.6L8.6 10.5" />
    </svg>
  );
}

const labelStyle = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-faint)', marginBottom: '8px' };

export default function ClarityCall() {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [shared, setShared] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  // Claimed popup offer: { claimToken, code, deadline (performance.now() clock) }.
  const [flashClaim, setFlashClaim] = useState(null);
  const [flashLeft, setFlashLeft] = useState(0);

  useEffect(() => {
    if (!flashClaim) return undefined;
    const tick = () => {
      const s = Math.max(0, Math.ceil((flashClaim.deadline - performance.now()) / 1000));
      setFlashLeft(s);
      if (s === 0) setFlashClaim(null);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [flashClaim]);

  // A page restored from the back/forward cache must not keep the discount.
  useEffect(() => {
    const onShow = (e) => { if (e.persisted && flashClaim) window.location.reload(); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, [flashClaim]);

  // The ₹999 rate is coupon-gated (see BookingModal) — this page always
  // shows the full ₹1,999 price up top, before checkout.
  const pricing = getClarityPricing();
  const location = useLocation();

  // Meta Pixel ViewContent, once per arrival on this page.
  useEffect(() => {
    trackClarityViewContent(location.key, priceToNumber(pricing.price));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => {
    track('view_item', {
      currency: 'INR',
      value: priceToNumber(CLARITY.price),
      items: [{ item_id: CLARITY.sessionId, item_name: CLARITY.name, item_category: 'session', price: priceToNumber(CLARITY.price) }],
    });
  }, []);

  const handleShare = async () => {
    const shareData = { title: 'Career Clarity with Krish Lalwani', text: CLARITY.desc, url: window.location.href };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch { /* user cancelled */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <>
      <PageMeta
        title="Career Clarity with Krish"
        description={CLARITY.desc}
        path="/education/clarity-call"
      />

      <div style={{ position: 'relative', overflow: 'hidden', minHeight: '560px', background: '#000000', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        {/* Krish planning in the stands of an empty stadium. Phones get a
            tighter crop centred on him; desktop shows the full ground. */}
        <picture>
          <source media="(max-width: 767px)" srcSet="/education/clarity-hero-mobile-v3.webp" width="800" height="889" />
          <img
            src="/education/clarity-hero-1920.webp"
            srcSet="/education/clarity-hero-1200.webp 1200w, /education/clarity-hero-1920.webp 1920w"
            sizes="100vw" width="1920" height="800"
            alt="" aria-hidden="true" fetchpriority="high" decoding="async" className="cc-hero-photo"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '58% 40%', display: 'block', zIndex: 0 }}
          />
        </picture>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 35%, rgba(0,0,0,0.25) 65%, rgba(0,0,0,0.75) 100%)', zIndex: 0 }} />
        {/* Heading sits at the bottom of the photo, over its darker lower edge */}
        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '200px 32px 48px' }}>
          <Reveal>
            <div style={{ fontSize: '13px', letterSpacing: '0.18em', fontWeight: 700, backgroundImage: 'var(--kore-gradient)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', marginBottom: '20px' }}>1:1 CALL</div>
            <h1 style={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.02em', lineHeight: 0.95, fontSize: 'clamp(30px,4.6vw,52px)', color: '#FFFFFF', margin: '0 0 18px' }}>
              Career Clarity with Krish
            </h1>
            <p style={{ fontSize: '17px', lineHeight: 1.6, color: 'rgba(255,255,255,0.75)', maxWidth: '620px', margin: 0, textAlign: 'justify' }}>{CLARITY.desc}</p>
          </Reveal>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '56px 32px 0' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', alignItems: 'center', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: 'var(--text-muted)' }}><ClockIcon /> 30 mins</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: 'var(--text-muted)' }}><VideoIcon /> Google Meet</div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(34,197,94,0.12)', color: '#22c55e', fontSize: '13px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px' }}>
            <StarIcon /> 4.8
          </span>
          {CLARITY.featured && (
            <span style={{ background: 'rgba(var(--border-rgb),0.08)', color: ACCENT, fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px' }}>Most Popular</span>
          )}
          {pricing.promoActive && (
            <span style={{ fontSize: '15px', color: 'var(--text-faint)', textDecoration: 'line-through' }}>{flashClaim ? pricing.price : pricing.originalPrice}</span>
          )}
          <span style={{ fontWeight: 900, fontSize: '24px', color: 'var(--text)' }}>{flashClaim ? formatINR(CLARITY_FLASH_TOTAL_PAISE) : pricing.price}</span>
          {pricing.promoActive && (
            <span style={{ background: 'var(--kore-gradient)', color: '#FFFFFF', fontSize: '12px', fontWeight: 800, letterSpacing: '0.02em', padding: '4px 10px', borderRadius: '999px' }}>{flashClaim ? discountPercent(formatINR(CLARITY_FLASH_TOTAL_PAISE), pricing.price) : discountPercent(pricing.price, pricing.originalPrice)}% OFF</span>
          )}
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 32px 96px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 380px', gap: '48px', alignItems: 'start' }} className="grid-2col">
        <div>
          <div style={labelStyle}>ABOUT SESSION</div>
          <p style={{ fontSize: '15.5px', lineHeight: 1.65, color: 'var(--text)', margin: '0 0 24px', textAlign: 'justify' }}>
            In this exclusive session, you'll engage in a direct and insightful conversation with me. It is designed to provide you with a safe space to discuss the challenges and questions you currently face. During the session, I will attentively listen to your concerns and offer a tailored approach to a solution. Book your 1:1 session now and embark on a journey of personalised support and expertise with me.
          </p>

          <button
            type="button"
            onClick={handleShare}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontFamily: 'inherit', fontSize: '14px', fontWeight: 600, color: 'var(--text)', background: 'transparent', border: '1px solid rgba(var(--border-rgb),0.16)', padding: '11px 18px', borderRadius: '8px', cursor: 'pointer', marginBottom: '44px' }}
          >
            <ShareIcon /> {shared ? 'Link copied' : 'Share this session'}
          </button>

          <div style={{ borderTop: '1px solid rgba(var(--border-rgb),0.1)', paddingTop: '32px' }}>
            <div style={{ fontWeight: 800, fontSize: '20px', letterSpacing: '-0.01em', marginBottom: '16px' }}>Reviews &amp; Ratings</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px' }}>
              {REVIEW_TAGS.map((t) => (
                <span key={t.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(var(--border-rgb),0.06)', border: '1px solid rgba(var(--border-rgb),0.1)', fontSize: '13px', color: 'var(--text)', padding: '6px 12px', borderRadius: '999px' }}>
                  {t.label} <span style={{ color: 'var(--text-faint)' }}>{t.count}</span>
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '6px' }}>
              {TESTIMONIALS.map((t, i) => (
                <button
                  key={t.video}
                  type="button"
                  onClick={() => setActiveVideo(i)}
                  aria-label="Play testimonial video"
                  style={{ position: 'relative', flex: '0 0 150px', aspectRatio: '3/4', borderRadius: '12px', overflow: 'hidden', border: 'none', padding: 0, cursor: 'pointer', background: '#000000' }}
                >
                  <img src={t.poster} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.05) 45%, rgba(0,0,0,0.8) 100%)' }} />
                  <span style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '46px', height: '46px', borderRadius: '50%', background: 'var(--kore-gradient)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <PlayIcon />
                  </span>
                  <div style={{ position: 'absolute', left: '10px', right: '10px', bottom: '10px', color: '#FFFFFF', fontSize: '12.5px', fontWeight: 800, lineHeight: 1.3, textAlign: 'left' }}>{t.caption}</div>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', paddingBottom: '6px', marginTop: '22px' }}>
              {WRITTEN_TESTIMONIALS.map((t) => (
                <div key={t.name} style={{ flex: '0 0 280px', border: '1px solid rgba(var(--border-rgb),0.1)', borderRadius: '12px', padding: '16px 18px', background: 'rgba(var(--border-rgb),0.03)' }}>
                  <p style={{ fontSize: '14px', lineHeight: 1.55, color: 'var(--text)', margin: '0 0 10px', textAlign: 'justify' }}>&ldquo;{t.quote}&rdquo;</p>
                  <div style={{ fontSize: '13px', fontWeight: 800 }}>{t.name}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{t.role}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div id="clarity-slots" className="desktop-sticky-card" style={{ position: 'sticky', top: '24px', scrollMarginTop: '90px' }}>
        {flashClaim && (
          <div aria-live="polite" style={{ fontSize: '13.5px', fontWeight: 600, color: '#22c55e', border: '1px dashed #22c55e', background: 'rgba(34,197,94,0.06)', borderRadius: '10px', padding: '10px 12px', marginBottom: '14px' }}>
            Code {flashClaim.code} applied: {formatINR(CLARITY_FLASH_TOTAL_PAISE)}. Pick a time and go to payment in the next{' '}
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.floor(flashLeft / 60)}:{String(flashLeft % 60).padStart(2, '0')}</span> to keep this price.
          </div>
        )}
        <SlotPicker
          sessionId="clarity"
          onConfirm={(slot) => { setSelectedSlot(slot); setShowModal(true); }}
        />
        </div>
      </div>

      <ClarityOfferPopup
        paused={showModal || activeVideo !== null}
        disabled={Boolean(flashClaim)}
        onClaim={(claim) => {
          setFlashClaim(claim);
          document.getElementById('clarity-slots')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {showModal && (
        <BookingModal
          flashClaim={flashClaim}
          sessionId="clarity"
          sessionName={CLARITY.name}
          price={CLARITY.price}
          initialSlot={selectedSlot}
          onClose={() => setShowModal(false)}
        />
      )}

      {activeVideo !== null && (
        <div
          role="dialog" aria-modal="true" aria-label="Testimonial video"
          onClick={() => setActiveVideo(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: '420px' }}>
            <video key={TESTIMONIALS[activeVideo].video} src={TESTIMONIALS[activeVideo].video} controls autoPlay style={{ width: '100%', maxHeight: '80vh', borderRadius: '12px', display: 'block', background: '#000000' }} />
            <button
              onClick={() => setActiveVideo(null)}
              aria-label="Close video"
              style={{ position: 'absolute', top: '-44px', right: 0, background: 'none', border: 'none', color: '#FFFFFF', fontSize: '28px', cursor: 'pointer', lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
}
