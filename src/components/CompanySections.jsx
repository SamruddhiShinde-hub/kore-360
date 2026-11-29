import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EVENT_CAPABILITIES } from '../eventsContent.js';
import { HOME_PROCESS } from '../data.js';
import { FOUNDER_WORK, KORE_PROJECTS, projectsIn } from '../workContent.js';
import { openEventEnquiry } from './GlobalEnquiry.jsx';
import { track } from '../lib/analytics.js';
import { useInView, usePrefersReducedMotion } from '../lib/motion.js';
import '../company.css';

// Responsive picture for the art pack: mobile source ≤767px, desktop fallback.
export function ArtPic({ name, alt, dims, className, loading = 'lazy', priority = false }) {
  const d = dims.desktop;
  const m = dims.mobile;
  return (
    <picture className={className}>
      <source media="(max-width: 767px)" srcSet={`/revamp/mobile/${name}.webp`} width={m.width} height={m.height} />
      <img src={`/revamp/desktop/${name}.webp`} alt={alt} width={d.width} height={d.height} loading={priority ? undefined : loading} fetchpriority={priority ? 'high' : undefined} decoding="async" />
    </picture>
  );
}

// Caption that says what a picture documents: project, role, stage.
function workCaption(p) {
  if (p.kind === 'founder') {
    const roles = p.roles || [];
    const years = roles.flatMap((r) => (r.dates.match(/\d{4}/g) || []).map(Number));
    const span = years.length ? (Math.min(...years) === Math.max(...years) ? `${years[0]}` : `${Math.min(...years)}–${Math.max(...years)}`) : '';
    const who = roles.length > 1 ? `Krish Lalwani, ${roles.length} roles` : `Krish Lalwani, ${roles[0]?.role || 'founder role'}`;
    return { label: 'Founder experience', who, when: span };
  }
  return { label: 'KORE 360 project', who: p.scope, when: p.location };
}

// ---- Selected work: one large documented piece, two supporting ----
export function WorkSpread({ heading = 'Selected work', intro, source = 'home_work' }) {
  // Published work with a cover only (drafts are visible in dev builds).
  const list = [...KORE_PROJECTS, ...FOUNDER_WORK].filter((p) => p.publish && p.cover?.src).slice(0, 3);
  const leadRef = useRef(null);
  const settled = useInView(leadRef, { threshold: 0.5 });
  if (!list.length) return null;
  const [lead, ...rest] = list;
  const lc = workCaption(lead);
  return (
    <section className="cs-work rv-ivory" aria-labelledby="cs-work-title">
      <div className="rv-wrap">
        <div className="cs-head">
          <p className="rv-eyebrow">Evidence</p>
          <h2 id="cs-work-title" className="rv-h2">{heading}</h2>
          {intro && <p className="rv-lede">{intro}</p>}
        </div>
        <div className="cs-work-grid">
          <Link to={`/work/${lead.slug}`} className="cs-work-lead" ref={leadRef} onClick={() => track('select_content', { content_type: 'portfolio', item_id: lead.slug, placement: source })}>
            <span className={`cs-work-img${settled ? ' is-settled' : ''}`}>
              <img src={lead.cover.srcSmall || lead.cover.src} srcSet={lead.cover.srcSmall ? `${lead.cover.srcSmall} 800w, ${lead.cover.src} ${lead.cover.w}w` : undefined} sizes="(max-width: 767px) 100vw, 760px" alt={lead.cover.alt} width={lead.cover.w} height={lead.cover.h} loading="lazy" decoding="async" style={{ objectPosition: lead.cover.focal }} />
            </span>
            <span className="cs-work-cap">
              <span className="cs-tag">{lc.label}</span>
              <strong className="cs-work-title">{lead.title}</strong>
              <span>{lc.who}{lc.when ? ` · ${lc.when}` : ''}</span>
              <span className="cs-work-desc">{lead.role}</span>
            </span>
          </Link>
          <ul className="cs-work-side">
            {rest.map((p) => {
              const c = workCaption(p);
              return (
                <li key={p.slug}>
                  <Link to={`/work/${p.slug}`} className="cs-work-item" onClick={() => track('select_content', { content_type: 'portfolio', item_id: p.slug, placement: source })}>
                    <span className="cs-work-thumb"><img src={p.cover.srcSmall || p.cover.src} alt={p.cover.alt} width={p.cover.w} height={p.cover.h} loading="lazy" decoding="async" style={{ objectPosition: p.cover.focal }} /></span>
                    <span className="cs-work-cap">
                      <span className="cs-tag">{c.label}</span>
                      <strong className="cs-work-title">{p.title}</strong>
                      <span>{c.who}{c.when ? ` · ${c.when}` : ''}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="cs-note">Founder experience means roles Krish Lalwani held himself, before or alongside KORE 360. KORE 360 company case studies are published here once clients approve them.</p>
        <Link to="/work" className="rv-link">See all work →</Link>
      </div>
    </section>
  );
}

// ---- Service selector: planning / delivery / production ----
const GROUPS = [
  { id: 'planning', label: 'Planning', intro: 'Before anything is booked: the format, the money and the partners.', ids: ['sports', 'sponsorship'] },
  { id: 'delivery', label: 'Delivery', intro: 'On the day: people, guests and the event itself.', ids: ['corporate', 'activations', 'hospitality', 'entertainment'] },
  { id: 'production', label: 'Production', intro: 'What the audience sees: the venue, the stage and the screens.', ids: ['decor', 'production'] },
];

export function ServiceSelector({ source = 'home_services' }) {
  const [active, setActive] = useState('planning');
  const tabs = useRef({});
  const group = GROUPS.find((g) => g.id === active);
  const onKey = (e, i) => {
    const to = { ArrowRight: (i + 1) % GROUPS.length, ArrowLeft: (i - 1 + GROUPS.length) % GROUPS.length }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setActive(GROUPS[to].id);
    tabs.current[GROUPS[to].id]?.focus();
  };
  return (
    <section id="services" className="cs-services rv-charcoal" aria-labelledby="cs-services-title">
      <div className="rv-wrap">
        <div className="cs-head">
          <p className="rv-eyebrow">What KORE 360 handles</p>
          <h2 id="cs-services-title" className="rv-h2">Services, by stage of the event</h2>
        </div>
        <div className="cs-tabs" role="tablist" aria-label="Service stage">
          {GROUPS.map((g, i) => (
            <button key={g.id} ref={(el) => { tabs.current[g.id] = el; }} type="button" role="tab" id={`cs-tab-${g.id}`} aria-selected={active === g.id} aria-controls={`cs-panel-${g.id}`} tabIndex={active === g.id ? 0 : -1}
              className={`cs-tab${active === g.id ? ' is-on' : ''}`} onClick={() => setActive(g.id)} onKeyDown={(e) => onKey(e, i)}>{g.label}</button>
          ))}
        </div>
        <div id={`cs-panel-${group.id}`} role="tabpanel" aria-labelledby={`cs-tab-${group.id}`} className="cs-panel">
          <p className="cs-panel-intro">{group.intro}</p>
          <ul className="cs-svc-list">
            {group.ids.map((id) => {
              const c = EVENT_CAPABILITIES.find((x) => x.id === id);
              const hasWork = c.category && projectsIn(c.category).length > 0;
              return (
                <li key={c.id} className="cs-svc">
                  <h3 className="rv-h3">{c.name}</h3>
                  <p>{c.desc}</p>
                  <div className="cs-svc-actions">
                    <button type="button" className="rv-btn rv-btn--quiet cs-svc-btn" aria-haspopup="dialog"
                      onClick={() => openEventEnquiry({ service: c.service, source, league: c.id === 'sports' })}>
                      {c.id === 'sports' ? 'Tell us about your league' : 'Tell us about your event'}<span className="sr-only"> ({c.name})</span>
                    </button>
                    {hasWork ? <Link to={`/work?category=${c.category}`} className="rv-link">See the work</Link>
                      : c.anchor ? <Link to={c.anchor} className="rv-link">What's included</Link> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

// ---- Delivery process: stage highlights as it reaches the viewport ----
const EXAMPLE_BRIEF = [
  ['Event', 'Corporate cricket day for employees'],
  ['City', 'Pune'],
  ['When', 'Tentatively February; date not fixed'],
  ['Size', '12 teams of 10, about 300 guests'],
  ['Budget', 'Not decided yet'],
];

export function ProcessScroller({ dims }) {
  const [current, setCurrent] = useState(0);
  const refs = useRef([]);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setCurrent(Number(e.target.dataset.i)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section className="cs-process rv-ivory" aria-labelledby="cs-process-title">
      <div className="rv-wrap cs-process-grid">
        <div className="cs-process-media">
          <figure className="cs-process-fig">
            <ArtPic name="event-planning-desk" dims={dims} alt="Illustration of a planning desk: a hand-drawn stadium site plan with an orange route marked, a walkie-talkie and a pencil" className="cs-full" />
            <figcaption className="rv-cap">Illustration of the planning stage (not a client project).</figcaption>
          </figure>
        </div>
        <div className="cs-process-steps">
          <p className="rv-eyebrow">How an engagement runs</p>
          <h2 id="cs-process-title" className="rv-h2">Four stages, one team</h2>
          <ol className="cs-steps">
            {HOME_PROCESS.map((p, i) => (
              <li key={p.step} ref={(el) => { refs.current[i] = el; }} data-i={i} className={`cs-step${current === i && !reduced ? ' is-current' : ''}`}>
                <span className="cs-step-num">{p.step}</span>
                <div><h3 className="rv-h3">{p.name}</h3><p>{p.desc}</p></div>
              </li>
            ))}
          </ol>
          <div className="cs-brief">
            <p className="cs-brief-label">Example: a useful first brief</p>
            <dl>{EXAMPLE_BRIEF.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <p className="cs-brief-note">That's enough for a first reply. Unknown dates and budgets are fine.</p>
            <button type="button" className="rv-btn rv-btn--primary" aria-haspopup="dialog" onClick={() => openEventEnquiry({ source: 'process_example' })}>Tell us about your event</button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---- Final company enquiry ----
export function FinalEnquiry({ source = 'home_final', title = 'Have an event in mind?', text = 'A league, a corporate day or a brand experience: share what you know so far and we will take it from there.' }) {
  return (
    <section className="cs-final rv-charcoal" aria-labelledby={`cs-final-${source}`}>
      <div className="rv-wrap cs-final-inner">
        <h2 id={`cs-final-${source}`} className="rv-h2">{title}</h2>
        <p className="rv-lede">{text}</p>
        <div className="rv-actions">
          <button type="button" className="rv-btn rv-btn--primary" aria-haspopup="dialog" onClick={() => openEventEnquiry({ source })}>Tell us about your event</button>
          <Link to="/work" className="rv-link">See our work</Link>
        </div>
      </div>
    </section>
  );
}
