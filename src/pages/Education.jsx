import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { SESSIONS, getClarityPricing } from '../data.js';
import PageMeta from '../components/PageMeta.jsx';
import WhatsAppCta from '../components/WhatsAppCta.jsx';
import ReviewWall from '../components/ReviewWall.jsx';
import { XmasSeasonalCard, useXmasLive } from '../components/Xmas.jsx';
import { track } from '../lib/analytics.js';
import { useInView } from '../lib/motion.js';
import { formatOfferEnd } from '../lib/quote.js';
import heroCoverImg from '../assets/clarity-call-cover.png';
import '../education.css';

const EBOOK = SESSIONS.find((s) => s.sessionId === 'ebook');
const WEBINAR = SESSIONS.find((s) => s.sessionId === 'webinar');

// Two available choices first; the holiday price shows beside the call only
// while the campaign runs. Sold-out webinar and WhatsApp come after.
function Choices() {
  const live = useXmasLive();
  const p = getClarityPricing();
  const ref = useRef(null);
  const shown = useInView(ref, { threshold: 0.15 });
  const choices = [
    {
      id: 'clarity', lead: 'I want a plan for my career', product: '1:1 Clarity Call with Krish',
      who: 'You have a background (a degree, a job, a sport) and want to know where it fits in the industry.',
      get: ['Which roles suit your background', 'What to build before applying', 'Where to look for a first opportunity'],
      format: '30 minutes on Google Meet, at a time you pick',
      price: p.price, priceNote: live && p.withCodePrice ? `${p.withCodePrice} with ${p.campaignCode}, entered at checkout, until ${formatOfferEnd(p.offerEndsAt)}` : null,
      cta: 'See available times', to: '/education/clarity-call#choose-time',
    },
    {
      id: 'ebook', lead: 'I want to explore the industry myself', product: 'Behind the Field, the e-book',
      who: 'You are starting from zero and want the full map before spending more.',
      get: ['What each of the nine departments does', 'Entry pay and how careers progress', 'The four ways people break in'],
      format: 'Read online in your browser; personal link by email',
      price: EBOOK.price, priceNote: null,
      cta: 'Read a sample page', to: '/education/ebook#sample',
    },
  ];
  return (
    <ul ref={ref} className={`edu-choices${shown ? ' is-in' : ''}`}>
      {choices.map((c, i) => (
        <li key={c.id} className="edu-choice" style={{ '--i': i }}>
          <p className="edu-choice-lead">{c.lead}</p>
          <h2 className="edu-choice-product">{c.product}</h2>
          <dl className="edu-choice-facts">
            <div><dt>Who it's for</dt><dd>{c.who}</dd></div>
            <div><dt>What you get</dt><dd><ul>{c.get.map((g) => <li key={g}>{g}</li>)}</ul></dd></div>
            <div><dt>Format</dt><dd>{c.format}</dd></div>
            <div><dt>Price</dt><dd><strong className="edu-price">{c.price}</strong>{c.priceNote && <span className="edu-price-note">{c.priceNote}</span>}</dd></div>
          </dl>
          <Link to={c.to} className="rv-btn rv-btn--primary edu-choice-cta" onClick={() => track('select_content', { content_type: 'cta', item_id: c.id, placement: 'education_choice' })}>{c.cta}</Link>
        </li>
      ))}
    </ul>
  );
}

export default function Education() {
  return (
    <>
      <PageMeta
        title="Education: Clarity Calls and the Behind the Field e-book"
        description="Where do you want to start in sport? Book a 30-minute 1:1 Clarity Call with Krish Lalwani, or read Behind the Field (₹99) to explore the industry yourself."
        path="/education"
        image="/education/clarity-card.webp"
      />

      <div className="rv-ivory edu">
        <header className="rv-wrap edu-head">
          <div className="edu-head-copy">
            <p className="rv-eyebrow">KORE 360 Education</p>
            <h1 className="rv-h1">Where do you want to start in sport?</h1>
            <p className="rv-lede">Two ways in, from people who have worked match days. Pick the one that fits how you like to learn.</p>
            <p className="edu-jumps">Jump to: <Link to="/education/clarity-call#choose-time" className="rv-link">available call times</Link> · <Link to="/education/ebook#sample" className="rv-link">the book sample</Link></p>
          </div>
          <figure className="edu-head-photo">
            <img src={heroCoverImg} alt="Krish Lalwani on a 1:1 career call at his laptop" width="1600" height="900" fetchpriority="high" />
          </figure>
        </header>

        <section className="rv-wrap" aria-label="Choose how to start">
          <Choices />
        </section>

        <section className="rv-wrap edu-season" aria-label="Christmas offer">
          <XmasSeasonalCard placement="education" />
        </section>

        <section className="rv-wrap edu-more" aria-labelledby="edu-more-title">
          <h2 id="edu-more-title" className="rv-h3">Also from KORE 360 Education</h2>
          <div className="edu-more-grid">
            <div className="edu-more-item">
              <p className="edu-more-tag">{WEBINAR.soldOut ? 'Sold out' : 'Live webinar'}</p>
              <h3 className="edu-more-name">{WEBINAR.name}: {WEBINAR.eventDate}</h3>
              <p>{WEBINAR.desc}</p>
              <Link to="/education/live-webinar" className="rv-link">Webinar details</Link>
            </div>
            <div className="edu-more-item">
              <p className="edu-more-tag">Questions first?</p>
              <h3 className="edu-more-name">Ask before you buy</h3>
              <p>Not sure which to pick? Message Krish on WhatsApp, or see the FAQ for orders you've already placed.</p>
              <div className="rv-actions">
                <WhatsAppCta source="education_more" label="Ask on WhatsApp" text="Hi Krish, I have a question about KORE 360 Education." />
                <Link to="/education/faq" className="rv-link">Help with an existing order</Link>
              </div>
            </div>
          </div>
        </section>

        <div className="rv-wrap edu-reviews">
          <ReviewWall id="reviews" heading="What students say after their Clarity Call" />
        </div>
      </div>
    </>
  );
}
