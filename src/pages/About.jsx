import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta.jsx';
import Reveal from '../components/Reveal.jsx';
import Gallery from '../components/Gallery.jsx';
import { ArtPic, FinalEnquiry } from '../components/CompanySections.jsx';
import { openEventEnquiry } from '../components/GlobalEnquiry.jsx';
import { track } from '../lib/analytics.js';
import { useInView } from '../lib/motion.js';
import { useRef } from 'react';
import { LINKS, HOME_PROCESS } from '../data.js';
import { EVENT_SERVICES } from '../eventsContent.js';
import { FOUNDER_ROLES } from '../workContent.js';
import ART from '../revampAssets.json';
import '../company.css';

// Served from public/about/ — WebP crops of the real event photos.
const HERO_DESKTOP = '/about/hero-v2-desktop.webp';
const HERO_MOBILE = '/about/hero-v2-mobile.webp';
const IMG_LOGISTICS = '/about/team-logistics.webp';
const dims = (name) => ({ desktop: ART[`assets/desktop/${name}.webp`], mobile: ART[`assets/mobile/${name}.webp`] });

// Founder's own experience at Legends League Cricket Masters in Doha —
// before KORE 360, not a KORE 360 project. Captions describe only what the
// photos show.
const INTERNATIONAL_PHOTOS = [
  { src: '/about/intl-doha-dusk.webp', srcSmall: '/about/intl-doha-dusk-800.webp', w: 1600, h: 1200, alt: 'A Legends League Cricket Masters match under floodlights at dusk in Doha, with Qatar Airways boards around the ground', caption: 'LLC Masters under lights, Doha' },
  { src: '/about/intl-llc-pitchside.webp', srcSmall: '/about/intl-llc-pitchside-800.webp', w: 1200, h: 1600, focal: 'center 30%', alt: 'Krish Lalwani pitchside in a Legends League Cricket jacket and accreditation, standing with an India Maharajas player after a match', caption: 'Pitchside at LLC Masters, on tournament accreditation' },
  { src: IMG_LOGISTICS, w: 1100, h: 733, alt: 'Players arriving with their luggage from the team bus at a Legends League Cricket venue in Qatar', caption: 'Team arrivals — the logistics side of the tournament' },
  { src: '/about/intl-raina-doha.webp', srcSmall: '/about/intl-raina-doha-800.webp', w: 1200, h: 1600, focal: 'center 35%', alt: 'Krish Lalwani with former India cricketer Suresh Raina in Doha', caption: 'With Suresh Raina in Doha' },
];
const BTS_PHOTOS = [
  { src: '/about/bts-venue-recce.webp', w: 700, h: 1000, tag: 'Planning', cls: 'ab-bts-tile--tall', alt: 'A KORE 360 team member checking the venue from the stands before a cricket match' },
  { src: '/about/bts-production.webp', w: 710, h: 533, tag: 'On-ground', cls: '', alt: 'Event crew coordinating on the field while a camera operator films during live match production' },
  { src: '/about/bts-studio.webp', w: 800, h: 600, tag: 'Production', cls: '', alt: 'A studio shoot set up with softbox lights and a camera on a tripod' },
  { src: '/about/bts-crew.webp', w: 800, h: 350, tag: 'The crew', cls: 'ab-bts-tile--wide', alt: 'Accredited operations crew standing together on the pitch inside an indoor cricket arena' },
];

const ABOUT_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'About KORE 360',
  url: 'https://kore360.in/about',
  mainEntity: {
    '@type': 'Organization',
    name: 'KORE 360',
    url: 'https://kore360.in/',
    slogan: 'Beyond Every Angle.',
    founder: { '@type': 'Person', name: 'Krish Lalwani', jobTitle: 'Founder', sameAs: [LINKS.krishInstagram] },
    sameAs: [LINKS.instagram],
  },
};

function InstagramIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
    </svg>
  );
}

// From operations to founding KORE 360: selected roles from Krish's CV
// (FOUNDER_ROLES), oldest first. Founding year is not recorded, so none is shown.
const TIMELINE_PICKS = [
  ['IPL | BCCI', 'Venue Team Assistant · Cricket Operations'],
  ['Legends League Cricket', 'Assistant Venue & Cricket Operations Manager'],
  ['Entertainers Cricket League', 'Cricket Operations Manager'],
  ['Indian Street Premier League', 'Central Cricket & Venue Operations Manager'],
  ['Legends League Cricket', 'Central Logistics Head'],
];
const TIMELINE = TIMELINE_PICKS.map(([org, role]) => FOUNDER_ROLES.find((r) => r.org === org && r.role === role)).filter(Boolean);

const CLIENTS = ['League owners and sports IP holders', 'Event organisers and promoters', 'Companies planning employee and corporate events', 'Brands planning launches and fan experiences'];

function AboutHero() {
  return (
    <section className="hx-hero" aria-labelledby="ab-hero-title">
      <picture>
        <source media="(max-width: 767px)" srcSet={HERO_MOBILE} />
        <img src={HERO_DESKTOP} alt="Krish Lalwani carrying the match stumps out on the field at an Entertainers Cricket League game" fetchpriority="high" decoding="async" width="1600" height="1065" className="hx-hero-img" />
      </picture>
      <div className="hx-hero-shade" aria-hidden="true" />
      <div className="hx-hero-content">
        <div className="hx-eyebrow hx-eyebrow--hero">ABOUT KORE 360</div>
        <h1 id="ab-hero-title" className="hx-hero-title">
          <span className="hx-hero-line">The operator behind</span>
          <span className="hx-hero-line hx-hero-title-accent">the event.</span>
        </h1>
        <p className="hx-hero-copy">KORE 360 is a sports and event management company. The team plans and runs leagues, corporate events and brand experiences, from the first budget to the final handover.</p>
        <div className="hx-ctas">
          <Link to="/work" className="hx-btn hx-btn--primary" onClick={() => track('select_content', { content_type: 'cta', item_id: 'work', placement: 'about_hero' })}>View our work</Link>
          <button type="button" className="hx-btn hx-btn--ghost" aria-haspopup="dialog" onClick={() => openEventEnquiry({ source: 'about_hero' })}>Discuss an event</button>
        </div>
      </div>
    </section>
  );
}

function Business() {
  return (
    <section className="rv-ivory rv-section" aria-labelledby="ab-biz">
      <div className="rv-wrap ab-biz">
        <div className="cs-head">
          <p className="rv-eyebrow">The business</p>
          <h2 id="ab-biz" className="rv-h2">What KORE 360 handles, and for whom</h2>
        </div>
        <div className="ab-biz-grid">
          <div>
            <h3 className="rv-h3">What the team handles</h3>
            <ul className="ab-list">{EVENT_SERVICES.map((s) => <li key={s.id}><strong>{s.name}.</strong> {s.desc}</li>)}</ul>
          </div>
          <div>
            <h3 className="rv-h3">Who commissions it</h3>
            <ul className="ab-list">{CLIENTS.map((c) => <li key={c}>{c}</li>)}</ul>
            <h3 className="rv-h3" style={{ marginTop: '28px' }}>How an engagement runs</h3>
            <ol className="ab-steps">{HOME_PROCESS.map((p) => <li key={p.step}><strong>{p.name}</strong> {p.desc}</li>)}</ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function FounderStory() {
  const ruleRef = useRef(null);
  const drawn = useInView(ruleRef, { threshold: 0.2 });
  return (
    <section className="rv-charcoal rv-section" aria-labelledby="ab-founder">
      <div className="rv-wrap ab-founder">
        <figure className="ab-portrait">
          <ArtPic name="krish-founder-studio" dims={dims('krish-founder-studio')} alt="Portrait of Krish Lalwani, founder of KORE 360, in a studio" className="ab-portrait-pic" />
        </figure>
        <div className="ab-founder-copy">
          <p className="rv-eyebrow">The founder</p>
          <h2 id="ab-founder" className="rv-h2">Krish Lalwani</h2>
          <p className="rv-lede">Krish started on the ground: venue teams, cricket operations and logistics across cricket leagues in India and Doha. KORE 360 grew out of that work. These are his own roles, listed separately from KORE 360's projects.</p>
          <ol ref={ruleRef} className={`ab-tl${drawn ? ' is-drawn' : ''}`}>
            {TIMELINE.map((r) => (
              <li key={`${r.org}-${r.dates}`}><span className="ab-tl-date">{r.dates}</span><strong>{r.role}</strong><span className="ab-tl-org">{r.org}</span></li>
            ))}
            <li><span className="ab-tl-date">Today</span><strong>Founder, KORE 360</strong><span className="ab-tl-org">Events, Education and Talent</span></li>
          </ol>
          <p className="ab-mentor">Krish also mentors people starting out in sport. <Link to="/education/clarity-call" className="rv-link">Book a career guidance call</Link></p>
          <div className="rv-actions">
            <Link to="/work?category=experience" className="rv-btn rv-btn--quiet">See Krish's full experience</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function FieldStrip() {
  return (
    <section className="rv-ivory ab-strip" aria-labelledby="ab-strip-title">
      <div className="rv-wrap">
        <h2 id="ab-strip-title" className="rv-h3">From the field</h2>
        <ul className="ab-strip-list">
          <li>
            <ArtPic name="krish-at-the-ground" dims={dims('krish-at-the-ground')} alt="Krish Lalwani pitchside with a player at a cricket ground at night" className="ab-strip-pic" />
            <p className="rv-cap">Pitchside on a league match night, from Krish's own operations work.</p>
          </li>
          <li>
            <ArtPic name="krish-field-archive" dims={dims('krish-field-archive')} alt="A video still of Krish Lalwani with a player on a match night" className="ab-strip-pic" />
            <p className="rv-cap">A video still from a league match night. Shown as founder history, not an endorsement.</p>
          </li>
          <li>
            <img src={IMG_LOGISTICS} alt="Players arriving with their luggage from the team bus at a Legends League Cricket venue in Qatar" width="1100" height="733" loading="lazy" decoding="async" className="ab-strip-img" />
            <p className="rv-cap">Team arrivals, Legends League Cricket, Qatar: the logistics side of a tournament.</p>
          </li>
        </ul>
      </div>
    </section>
  );
}

function BehindKore() {
  return (
    <section className="ab-bts" aria-labelledby="ab-bts">
      <div className="hx-shell ab-bts-grid">
        <Reveal className="ab-bts-copy">
          <div className="hx-eyebrow">BEHIND KORE 360</div>
          <h2 id="ab-bts" className="hx-h2">The team at work</h2>
          <p className="hx-body">Recces, production and the crew on the ground: the work that happens before an audience sees anything.</p>
          <div className="rv-actions" style={{ marginTop: '20px' }}>
            <button type="button" className="hx-btn hx-btn--primary" aria-haspopup="dialog" onClick={() => openEventEnquiry({ source: 'about_team' })}>Discuss an event</button>
            <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer" className="ab-ig" aria-label="KORE 360 on Instagram (opens in a new tab)"><InstagramIcon /> @kore360.in ↗</a>
          </div>
        </Reveal>
        <Reveal delay={1} className="ab-bts-collage">
          {BTS_PHOTOS.map((p) => (
            <figure key={p.src} className={`hx-photo ab-bts-tile ${p.cls}`.trim()}>
              <img src={p.src} alt={p.alt} loading="lazy" decoding="async" width={p.w} height={p.h} />
              <figcaption className="ab-bts-tag">{p.tag}</figcaption>
            </figure>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function InternationalExperience() {
  return (
    <section className="hx-section hx-section--charcoal" aria-labelledby="ab-intl">
      <div className="hx-shell">
        <Reveal className="hx-head">
          <div className="hx-eyebrow">INTERNATIONAL EXPERIENCE</div>
          <h2 id="ab-intl" className="hx-h2 hx-h2--gateway">Legends League Cricket Masters, Doha.</h2>
          <div className="ab-label ab-label--dark">Founder experience · before KORE 360 · not a KORE 360 project</div>
          <p className="hx-lede">Krish was Assistant Venue &amp; Cricket Operations Manager at Legends League Cricket Masters in Doha, Qatar (Feb – Mar 2023), in his own professional capacity, on the tournament&apos;s venue and cricket operations.</p>
        </Reveal>
        <Gallery images={INTERNATIONAL_PHOTOS} label="Legends League Cricket Masters, Doha" id="ab-intl-gallery" />
      </div>
    </section>
  );
}

export default function About() {
  return (
    <div className="about">
      <PageMeta
        fullTitle="About KORE 360 | Sports & Event Management | Krish Lalwani"
        description="KORE 360 plans and runs sports leagues, corporate events and brand experiences. Founded by Krish Lalwani after years in league venue, cricket operations and logistics roles."
        path="/about"
        jsonLd={ABOUT_JSON_LD}
        image="/about/hero-v2-desktop.webp"
      />
      <AboutHero />
      <Business />
      <FounderStory />
      <FieldStrip />
      <BehindKore />
      <InternationalExperience />
      <FinalEnquiry source="about_final" title="Planning an event?" text="Tell us what you know so far. The team will come back with how KORE 360 could run it." />
    </div>
  );
}
