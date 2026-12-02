import { HOME_SOCIAL } from '../../homeContent.js';
import { track } from '../../lib/analytics.js';
import Reveal from '../Reveal.jsx';
import InView from './InView.jsx';
import logo from '../../assets/Final - white logo-14.png';

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

// Two profile panels; no live feed embed (no third-party script, no tracking).
export default function StayConnected() {
  const s = HOME_SOCIAL;
  return (
    <section className="h3-section h3-social" aria-labelledby="h3-social-title">
      <div className="h3-shell">
        <Reveal className="h3-head">
          <h2 id="h3-social-title" className="h3-h2">{s.heading}</h2>
          <p className="h3-lede">{s.copy}</p>
        </Reveal>
        <InView as="ul" className="h3-social-grid">
          {s.profiles.map((p, i) => (
            <li key={p.id} className="h3-stagger" style={{ '--i': i }}>
              <a
                href={p.url} target="_blank" rel="noopener noreferrer" className={`h3-profile h3-profile--${p.id}`}
                onClick={() => track('homepage_instagram_click', { profile: p.id })}
              >
                <span className="h3-profile-img"><img src={p.image} alt={p.imageAlt} loading="lazy" decoding="async" style={{ objectPosition: p.focal }} /></span>
                <span className="h3-profile-shade" aria-hidden="true" />
                {p.showLogo && <img className="h3-profile-logo" src={logo} alt="KORE 360" width="261" height="250" loading="lazy" decoding="async" />}
                <span className="h3-profile-body">
                  <span className="h3-profile-handle"><InstagramIcon /> {p.handle}</span>
                  <span className="h3-profile-name">{p.name}</span>
                  <span className="h3-profile-desc">{p.desc}</span>
                  <span className="h3-profile-cta">{p.cta} <span aria-hidden="true" className="h3-ext">↗</span><span className="sr-only"> (opens Instagram in a new tab)</span></span>
                </span>
              </a>
            </li>
          ))}
        </InView>
      </div>
    </section>
  );
}
