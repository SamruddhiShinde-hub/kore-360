import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SESSIONS, getClarityPricing } from '../data.js';
import PageMeta from '../components/PageMeta.jsx';
import BookingModal from '../components/BookingModal.jsx';
import SlotPicker from '../components/SlotPicker.jsx';
import ReviewWall from '../components/ReviewWall.jsx';
import Snowfall from '../components/Snowfall.jsx';
import { CopyCode, useXmasLive } from '../components/Xmas.jsx';
import { track } from '../lib/analytics.js';
import { trackClarityViewContent } from '../lib/metaPixel.js';
import { useLocation } from 'react-router-dom';
import { formatOfferEnd } from '../lib/quote.js';
import heroCoverImg from '../assets/clarity-call-cover.png';
import '../clarity.css';

const CLARITY = SESSIONS.find((s) => s.sessionId === 'clarity');

const QUESTIONS = [
  'Which role fits my background?',
  'What should I build before applying?',
  'Where should I look for my first opportunity?',
];

// Price with and without the campaign code. The code is never applied for
// the visitor: they enter it themselves at checkout.
export function ClarityPrice() {
  const live = useXmasLive();
  const p = getClarityPricing();
  return (
    <div className="cc-price">
      <p className="cc-price-row">
        <span className="cc-price-now">{p.price}</span>
        {live && p.withCodePrice && <span className="cc-price-code">· {p.withCodePrice} with {p.campaignCode}</span>}
      </p>
      {live && p.withCodePrice ? (
        <div className="cc-price-note">
          <p>Enter the code at checkout to pay {p.withCodePrice}. Offer ends {formatOfferEnd(p.offerEndsAt)}.</p>
          <CopyCode source="clarity_price" />
        </div>
      ) : (
        <p className="cc-price-note"><span>30-minute 1:1 call on Google Meet.</span></p>
      )}
    </div>
  );
}

export default function ClarityCall() {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [slotNotice, setSlotNotice] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const live = useXmasLive();
  const pickerWrap = useRef(null);
  const pricing = getClarityPricing();

  const location = useLocation();
  useEffect(() => {
    trackClarityViewContent(location.key, pricing.regularPaise / 100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useEffect(() => {
    track('view_item', {
      currency: 'INR', value: pricing.regularPaise / 100,
      items: [{ item_id: 'clarity', item_name: CLARITY.name, item_category: 'session', price: pricing.regularPaise / 100 }],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Campaign links arrive as /education/clarity-call#choose-time: land on
  // the times (the coupon field still starts empty).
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
        description="Find your next step in sports management: 30 minutes on Google Meet with Krish Lalwani. Which role fits your background, what to build before applying, and where to look first."
        path="/education/clarity-call"
      />

      <div className="cc-page">
        <div className="cc-layout">
          <div className="cc-intro">
            <figure className="cc-portrait">
              <img src={heroCoverImg} alt="Krish Lalwani on a 1:1 video call at his laptop" width="1600" height="900" fetchpriority="high" />
              {live && <Snowfall desktop={8} mobile={4} />}
            </figure>
            <p className="cc-eyebrow">1:1 Clarity Call with Krish Lalwani</p>
            <h1 className="cc-title">Find your next step in sports management</h1>
            <p className="cc-sub">30 minutes on Google Meet · you pick the time · IST</p>
          </div>

          <div className="cc-priceblock"><ClarityPrice /></div>

          <div className="cc-picker" ref={pickerWrap}>
            <SlotPicker
              sessionId="clarity"
              value={selectedSlot}
              onChange={setSelectedSlot}
              onContinue={openDetails}
              refreshKey={refreshKey}
              notice={slotNotice}
            />
          </div>

          <div className="cc-questions-wrap">
            <h2 className="cc-h2">Bring questions like</h2>
            <ul className="cc-questions">
              {QUESTIONS.map((q) => <li key={q}>{q}</li>)}
            </ul>
            <p className="cc-small">Share your CV or LinkedIn before the call if you'd like feedback on it. The Google Meet invite arrives by email once payment is confirmed.</p>
            <a href="#reviews" className="cc-jump">Read student reviews ↓</a>
          </div>

          <aside className="cc-meet" aria-labelledby="cc-meet-title">
            <picture>
              <source media="(max-width: 767px)" srcSet="/revamp/mobile/krish-at-the-ground.webp" width="444" height="840" />
              <img src="/revamp/desktop/krish-at-the-ground.webp" alt="Krish Lalwani pitchside at a cricket ground at night" width="687" height="1300" loading="lazy" decoding="async" />
            </picture>
            <div>
              <h2 id="cc-meet-title" className="cc-meet-title">Meet Krish</h2>
              <p>Krish has worked match days from the ground up: venue and cricket operations, logistics and hospitality across cricket leagues in India and Doha, before founding KORE 360.</p>
              <p className="cc-meet-cap">Photo: Krish at a cricket ground on match night, from his own league work.</p>
              <Link to="/about" className="cc-meet-link">More about Krish →</Link>
            </div>
          </aside>
        </div>

        <div className="cc-reviews-wrap">
          <ReviewWall id="reviews" />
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
    </>
  );
}
