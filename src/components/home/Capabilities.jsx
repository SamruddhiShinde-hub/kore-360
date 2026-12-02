import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CAPABILITIES, capabilityById } from '../../homeContent.js';
import { track } from '../../lib/analytics.js';
import Reveal from '../Reveal.jsx';
import InView from './InView.jsx';
import CapabilityDrawer from './CapabilityDrawer.jsx';

const PARAM = 'capability';

// 12 photographic cards; each opens its drawer. The open capability lives in
// the URL (?capability=<id>) so it can be shared, and Back closes it.
export default function Capabilities() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const active = capabilityById(params.get(PARAM)) || null;
  const pushed = useRef(false);     // did *we* add the history entry?
  const openerId = useRef(null);    // card to return focus to

  // A deep link (or Back/Forward) that lands on a capability counts as open.
  useEffect(() => {
    if (!active) pushed.current = false;
  }, [active]);

  const open = (c) => {
    openerId.current = c.id;
    pushed.current = true;
    const next = new URLSearchParams(location.search);
    next.set(PARAM, c.id);
    navigate({ search: `?${next}` }, { preventScrollReset: true });
    track('homepage_capability_open', { capability_id: c.id, capability_name: c.name });
  };

  const close = useCallback(() => {
    const returnTo = openerId.current || params.get(PARAM);
    if (pushed.current) {
      pushed.current = false;
      navigate(-1);
    } else {
      const next = new URLSearchParams(params);
      next.delete(PARAM);
      setParams(next, { replace: true, preventScrollReset: true });
    }
    // Focus back on the originating card once the drawer has gone.
    setTimeout(() => document.getElementById(`cap-card-${returnTo}`)?.focus({ preventScroll: true }), 340);
  }, [navigate, params, setParams]);

  // Phones: three swipeable pages of four (2×2). Desktop: the same markup
  // flattens into one 4×3 grid (pages use display: contents in CSS).
  const pages = [CAPABILITIES.slice(0, 4), CAPABILITIES.slice(4, 8), CAPABILITIES.slice(8, 12)];
  const railRef = useRef(null);
  const [page, setPage] = useState(0);
  const onRailScroll = () => {
    const el = railRef.current;
    if (!el || !el.clientWidth) return;
    setPage(Math.round(el.scrollLeft / el.clientWidth));
  };
  const goTo = (i) => {
    const el = railRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <section id="services" className="h3-section h3-caps-section" aria-labelledby="h3-caps-title">
      <div className="h3-shell">
        <Reveal className="h3-head h3-head--caps">
          <p className="h3-eyebrow-sm">FROM BRIEF TO EXECUTION</p>
          <h2 id="h3-caps-title" className="h3-h2 h3-h2--caps">WHAT WE DELIVER</h2>
        </Reveal>
        <InView className="h3-caps" threshold={0.05}>
          <div className="h3-caps-rail" ref={railRef} onScroll={onRailScroll} data-lenis-prevent-touch>
            {pages.map((group, p) => (
              <div key={p} className="h3-caps-page" role="group" aria-label={`Capabilities ${p * 4 + 1}–${p * 4 + group.length} of 12`}>
                {group.map((c, j) => (
                  <button
                    key={c.id} type="button" id={`cap-card-${c.id}`} className="h3-cap h3-stagger" style={{ '--i': (p * 4 + j) % 4 }}
                    onClick={() => open(c)} aria-haspopup="dialog"
                  >
                    <span className="h3-cap-img">
                      <img src={c.image} alt="" width="800" height="800" loading="lazy" decoding="async" />
                    </span>
                    <span className="h3-cap-shade" aria-hidden="true" />
                    <span className="h3-cap-body">
                      <span className="h3-cap-num">{c.num}</span>
                      <span className="h3-cap-row">
                        <span className="h3-cap-name">{c.name}</span>
                        <span aria-hidden="true" className="h3-cap-arrow">→</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="h3-caps-pager">
            <button type="button" className="h3-icon-btn" onClick={() => goTo(Math.max(0, page - 1))} disabled={page === 0} aria-label="Previous capabilities">←</button>
            <div className="h3-dots" role="tablist" aria-label="Capability pages">
              {pages.map((_, i) => (
                <button
                  key={i} type="button" role="tab" aria-selected={page === i}
                  className={`h3-dot ${page === i ? 'is-active' : ''}`} onClick={() => goTo(i)}
                  aria-label={`Page ${i + 1} of 3`}
                />
              ))}
            </div>
            <button type="button" className="h3-icon-btn" onClick={() => goTo(Math.min(2, page + 1))} disabled={page === 2} aria-label="Next capabilities">→</button>
          </div>
        </InView>
      </div>
      <CapabilityDrawer capability={active} onClose={close} />
    </section>
  );
}
