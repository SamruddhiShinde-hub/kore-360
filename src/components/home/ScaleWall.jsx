import { useEffect, useRef, useState } from 'react';
import { HOME_METRICS } from '../../homeContent.js';
import { SHOW_DRAFTS } from '../../lib/drafts.js';

// THE SCALE WALL — four connected photographic panels, one per figure.
// Desktop: one full-width strip; the 500+ panel is widest at rest, and the
// hovered/focused panel expands while the others contract (flex-grow only,
// so text never clips). Phones: a 2×2 photo grid, no hover behaviour.
// On entering the viewport the wall reveals, a light sweep passes once, and
// the figures appear in sequence. Images are licensed Pexels stock, shown as
// illustration only (see `credit` in homeContent.js).
export default function ScaleWall() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const [active, setActive] = useState(null);

  // Observe the (never clipped) section, not the wall itself: the wall
  // starts clipped for its reveal, and a fully clipped element never reports
  // as intersecting. A timed fallback guarantees the wall is never left hidden.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) { setInView(true); return undefined; }
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); obs.disconnect(); }
    }, { threshold: 0.15 });
    obs.observe(el);
    const fallback = setTimeout(() => setInView(true), 2500);
    return () => { obs.disconnect(); clearTimeout(fallback); };
  }, []);

  if (!HOME_METRICS.approved && !SHOW_DRAFTS) return null;
  const items = HOME_METRICS.items;

  return (
    <section ref={ref} className="h3-scale" aria-labelledby="h3-scale-title">
      <div className="h3-shell h3-scale-head">
        <p className="h3-eyebrow-sm">{HOME_METRICS.eyebrow}</p>
        <h2 id="h3-scale-title" className="h3-scale-title">{HOME_METRICS.heading}</h2>
      </div>
      <div
        className={`h3-wall ${inView ? 'is-in' : ''} ${active ? 'has-active' : ''}`}
        onMouseLeave={() => setActive(null)}
      >
        {items.map((m, i) => (
          <figure
            key={m.id}
            className={`h3-wall-panel h3-wall-panel--${m.id} ${active === m.id ? 'is-active' : ''} ${m.feature ? 'is-feature' : ''}`}
            style={{ '--i': i }}
            tabIndex={0}
            onMouseEnter={() => setActive(m.id)}
            onFocus={() => setActive(m.id)}
            onBlur={() => setActive(null)}
            aria-label={`${m.prefix}${m.count}${m.suffix} ${m.label}`}
          >
            <picture>
              <source media="(max-width: 768px)" srcSet={m.imageMobile} />
              <img src={m.image} alt="" loading="eager" fetchpriority="low" decoding="async" style={{ objectPosition: m.focal }} />
            </picture>
            <span className="h3-wall-shade" aria-hidden="true" />
            <figcaption className="h3-wall-copy" aria-hidden="true">
              <span className="h3-wall-num">{m.prefix}{m.count}{m.suffix}</span>
              <span className="h3-wall-accent" />
              <span className="h3-wall-label">{m.label}</span>
            </figcaption>
          </figure>
        ))}
        <span className="h3-wall-sweep" aria-hidden="true" />
      </div>
      <p className="h3-shell h3-wall-note">Illustrative photography.</p>
    </section>
  );
}
