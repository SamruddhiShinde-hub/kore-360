import { Link } from 'react-router-dom';
import { FOUNDER } from '../eventsContent.js';
import { FOUNDER_ROLES } from '../workContent.js';
import { track } from '../lib/analytics.js';

// Concise, factual founder proof: Krish's own field roles (from his CV),
// labelled as his individual roles, not KORE 360 contracts. Used on the
// Clarity Call page (compact) and About (with two next steps).
const HIGHLIGHT_ORGS = ['Legends League Cricket', 'Entertainers Cricket League', 'IPL | BCCI'];
const HIGHLIGHTS = HIGHLIGHT_ORGS.map((org) => FOUNDER_ROLES.find((r) => r.org === org)).filter(Boolean);

export default function FounderProof({ variant = 'compact', source = 'founder_proof' }) {
  return (
    <aside className={`fp fp--${variant}`} aria-label="About Krish Lalwani">
      <img className="fp-img" src={FOUNDER.portrait} alt={FOUNDER.portraitAlt} width="96" height="128" loading="lazy" decoding="async" style={{ objectPosition: FOUNDER.focal }} />
      <div className="fp-body">
        <p className="fp-name"><strong>{FOUNDER.name}</strong> <span>{FOUNDER.role}</span></p>
        <p className="fp-label">Krish's own roles on the ground include:</p>
        <ul className="fp-roles">
          {HIGHLIGHTS.map((r) => (
            <li key={`${r.org}-${r.dates}`}>{r.role}, <em>{r.org}</em> <span>({r.dates})</span></li>
          ))}
        </ul>
        {variant === 'full' ? (
          <div className="fp-ctas">
            <Link to="/education/clarity-call" className="hx-btn hx-btn--primary" onClick={() => track('select_content', { content_type: 'cta', item_id: 'clarity_call', placement: source })}>Get career guidance</Link>
            <Link to="/events" className="hx-btn hx-btn--ghost fp-ghost" onClick={() => track('select_content', { content_type: 'cta', item_id: 'event_enquiry', placement: source })}>Plan an event with KORE 360</Link>
          </div>
        ) : (
          <Link to="/about" className="fp-more">More about Krish →</Link>
        )}
      </div>
    </aside>
  );
}
