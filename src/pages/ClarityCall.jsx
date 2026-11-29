import { useEffect, useRef, useState } from 'react';
import { SESSIONS, TESTIMONIALS, WRITTEN_TESTIMONIALS } from '../data.js';
import PageMeta from '../components/PageMeta.jsx';
import BookingModal from '../components/BookingModal.jsx';
import SlotPicker from '../components/SlotPicker.jsx';
import FounderProof from '../components/FounderProof.jsx';
import { track } from '../lib/analytics.js';
import { trackClarityViewContent } from '../lib/metaPixel.js';
import { useLocation } from 'react-router-dom';
import { useQuote, formatINR, formatOfferEnd } from '../lib/quote.js';
import heroCoverImg from '../assets/clarity-call-cover.png';
import '../clarity.css';

const CLARITY = SESSIONS.find((s) => s.sessionId === 'clarity');

// One review in the decision area — quoted exactly as written, attributed.
const FEATURED = WRITTEN_TESTIMONIALS.find((t) => t.name === 'Jahanvi Rathod') || WRITTEN_TESTIMONIALS[0];
const MORE_REVIEWS = WRITTEN_TESTIMONIALS.filter((t) => t !== FEATURED);

const EXAMPLE_QUESTIONS = [
  'My degree isn\'t in sport. Which roles can I realistically go for first?',
  'Should I do a sports management course, or look for an internship now?',
  'Here\'s my CV: what\'s missing for an events or marketing role in sport?',
];

function PlayIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>;
}

// Price block shared by the decision area. "Applied" only after the server
// has confirmed the quote; the end date sits next to the price.
export function ClarityPrice({ compact = false }) {
  const { quote, verified } = useQuote('clarity');
  const discounted = quote.discountPaise > 0;
  return (
    <div className={`cc-price${compact ? ' is-compact' : ''}`}>
      <div className="cc-price-row">
        <span className="cc-price-now">{formatINR(quote.totalPaise)}</span>
        {discounted && <span className="cc-price-was">normally {formatINR(quote.regularPaise)}</span>}
        {discounted && <span className="cc-price-save">Flat {quote.percentOff}% off</span>}
      </div>
      {discounted && (
        <p className="cc-price-note" aria-live="polite">
          {verified ? <><strong>{quote.appliedCode} applied</strong> automatically · you save {formatINR(quote.discountPaise)}</> : 'Checking the Christmas offer…'}
          {quote.offerEndsAt && <> · offer ends {formatOfferEnd(quote.offerEndsAt)}</>}
        </p>
      )}
    </div>
  );
}

export default function ClarityCall() {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  const [slotNotice, setSlotNotice] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const { quote } = useQuote('clarity');
  const pickerWrap = useRef(null);
  const location = useLocation();

  useEffect(() => {
    trackClarityViewContent(location.key, quote.totalPaise / 100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => {
    track('view_item', {
      currency: 'INR', value: quote.totalPaise / 100,
      items: [{ item_id: 'clarity', item_name: CLARITY.name, item_category: 'session', price: quote.totalPaise / 100 }],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Campaign links arrive as /education/clarity-call#choose-time: land on
  // the times, after the route's scroll-to-top has run.
  useEffect(() => {
    if (window.location.hash !== '#choose-time') return undefined;
    const t = setTimeout(() => pickerWrap.current?.scrollIntoView({ behavior: 'auto', block: 'start' }), 350);
    return () => clearTimeout(t);
  }, []);

  const openDetails = (slot) => {
    setSlotNotice('');
    setSelectedSlot(slot);
    setShowModal(true);
  };

  // The time was taken between picking and paying: back to the picker with
  // fresh availability; the dialog's typed details are kept in memory.
  const onSlotUnavailable = (msg) => {
    setShowModal(false);
    setSelectedSlot(null);
    setSlotNotice(msg || 'That time was just taken. Your details are saved: pick another time to continue.');
    setRefreshKey((k) => k + 1);
    setTimeout(() => pickerWrap.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <>
      <PageMeta
        title="Clarity Call with Krish Lalwani"
        description="Find your next step in sports management: 30 minutes on Google Meet with Krish Lalwani to talk through your background, the roles that fit, and what to do first."
        path="/education/clarity-call"
      />

      <section className="cc-hero" aria-labelledby="cc-title">
        <img src={heroCoverImg} alt="Krish Lalwani on a video call at his laptop" className="cc-hero-img" width="1600" height="900" fetchpriority="high" />
        <div className="cc-hero-shade" aria-hidden="true" />
        <div className="cc-hero-inner">
          <p className="cc-eyebrow">1:1 Clarity Call</p>
          <h1 id="cc-title" className="cc-title">Find your next step in sports management</h1>
          <p className="cc-sub">30 minutes on Google Meet with Krish Lalwani</p>
        </div>
      </section>

      <div className="cc-layout">
        <div className="cc-decision">
          <p className="cc-outcome">Talk through your background, the roles that fit, and what to do first.</p>
          <ClarityPrice />
        </div>

        <div className="cc-picker" ref={pickerWrap}>
          <SlotPicker
            sessionId="clarity"
            value={selectedSlot}
            onChange={setSelectedSlot}
            onContinue={openDetails}
            priceLabel={formatINR(quote.totalPaise)}
            refreshKey={refreshKey}
            notice={slotNotice}
          />
        </div>

        <div className="cc-body">
          <figure className="cc-review">
            <blockquote>&ldquo;{FEATURED.quote}&rdquo;</blockquote>
            <figcaption><strong>{FEATURED.name}</strong><span>{FEATURED.role}</span></figcaption>
          </figure>

          <h2 className="cc-h2">Bring questions like</h2>
          <ul className="cc-questions">
            {EXAMPLE_QUESTIONS.map((q) => <li key={q}>{q}</li>)}
          </ul>
          <p className="cc-small">Share your CV or LinkedIn before the call if you'd like feedback on it. The Google Meet invite arrives by email once payment is confirmed.</p>

          <FounderProof variant="compact" />

          <details className="cc-more">
            <summary>Read {MORE_REVIEWS.length} more reviews and watch video reviews</summary>
            <div className="cc-more-body">
              <ul className="cc-videos">
                {TESTIMONIALS.map((t, i) => (
                  <li key={t.video}>
                    <button type="button" onClick={() => setActiveVideo(i)} aria-label={`Play video review: ${t.caption}`}>
                      <img src={t.poster} alt="" loading="lazy" decoding="async" />
                      <span className="cc-play" aria-hidden="true"><PlayIcon /></span>
                      <span className="cc-vcap">{t.caption}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <ul className="cc-reviews">
                {MORE_REVIEWS.map((t) => (
                  <li key={t.name}>
                    <p>&ldquo;{t.quote}&rdquo;</p>
                    <strong>{t.name}</strong>
                    <span>{t.role}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        </div>
      </div>

      {showModal && selectedSlot && (
        <BookingModal
          sessionId="clarity"
          sessionName={CLARITY.name}
          initialSlot={selectedSlot}
          onClose={() => setShowModal(false)}
          onSlotUnavailable={onSlotUnavailable}
          returnFocusSelector=".cc-picker .sp-primary"
        />
      )}

      {activeVideo !== null && (
        <div role="dialog" aria-modal="true" aria-label="Video review" onClick={() => setActiveVideo(null)} className="cc-video-back">
          <div onClick={(e) => e.stopPropagation()} className="cc-video-box">
            <video key={TESTIMONIALS[activeVideo].video} src={TESTIMONIALS[activeVideo].video} controls autoPlay playsInline />
            <button type="button" onClick={() => setActiveVideo(null)} aria-label="Close video" className="cc-video-x">×</button>
          </div>
        </div>
      )}
    </>
  );
}
