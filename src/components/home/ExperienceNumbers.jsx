import { useEffect, useRef, useState } from 'react';
import { HOME_METRICS } from '../../homeContent.js';
import { SHOW_DRAFTS } from '../../lib/drafts.js';
import { usePrefersReducedMotion } from '../../lib/motion.js';

const DURATION = 1200;
const easeOut = (t) => 1 - (1 - t) ** 3;

// Counts up once when the strip is meaningfully on screen. The final value
// is rendered (invisibly) underneath so the width never changes while counting.
function Counter({ item, start, reduced }) {
  const [n, setN] = useState(reduced ? item.count : 0);
  useEffect(() => {
    if (reduced) { setN(item.count); return undefined; }
    if (!start) return undefined;
    let raf;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / DURATION);
      setN(Math.round(easeOut(p) * item.count));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [start, reduced, item.count]);
  const final = `${item.prefix}${item.count}${item.suffix}`;
  return (
    <span className="h3-num-value" aria-label={final}>
      <span className="h3-num-sizer" aria-hidden="true">{final}</span>
      <span className="h3-num-live" aria-hidden="true">{item.prefix}{n}{item.suffix}</span>
    </span>
  );
}

export default function ExperienceNumbers() {
  const ref = useRef(null);
  const [start, setStart] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setStart(true); obs.disconnect(); }
    }, { threshold: 0.45 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!HOME_METRICS.approved && !SHOW_DRAFTS) return null;

  return (
    <section ref={ref} className="h3-numbers" aria-labelledby="h3-numbers-title">
      <div className="h3-shell">
        <div className="h3-numbers-head">
          <h2 id="h3-numbers-title" className="h3-kicker">{HOME_METRICS.heading}</h2>
          {!HOME_METRICS.approved && <span className="h3-draft">Draft · figures and attribution awaiting owner sign-off</span>}
        </div>
        <ul className="h3-numbers-grid">
          {HOME_METRICS.items.map((m, i) => (
            <li key={m.id} className={`h3-num ${start ? 'is-in' : ''}`} style={{ '--i': i }}>
              <Counter item={m} start={start} reduced={reduced} />
              <span className="h3-num-label">{m.label}</span>
            </li>
          ))}
        </ul>
        {HOME_METRICS.note && <p className="h3-numbers-note">{HOME_METRICS.note}</p>}
      </div>
    </section>
  );
}
