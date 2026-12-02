import { useCallback, useEffect, useRef } from 'react';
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

  return (
    <section id="services" className="h3-section h3-caps-section" aria-labelledby="h3-caps-title">
      <div className="h3-shell">
        <Reveal className="h3-head">
          <h2 id="h3-caps-title" className="h3-h2 h3-h2--xl">WHAT WE DELIVER</h2>
        </Reveal>
        <InView as="ul" className="h3-caps" threshold={0.05}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id} className="h3-stagger" style={{ '--i': i % 3 }}>
              <button
                type="button" id={`cap-card-${c.id}`} className="h3-cap"
                onClick={() => open(c)} aria-haspopup="dialog"
              >
                <span className="h3-cap-img">
                  <img src={c.image} alt="" width="800" height="600" loading="lazy" decoding="async" />
                </span>
                <span className="h3-cap-shade" aria-hidden="true" />
                <span className="h3-cap-body">
                  <span className="h3-cap-num">{c.num}</span>
                  <span className="h3-cap-name">{c.name}</span>
                  <span className="h3-cap-desc">{c.short}</span>
                  <span className="h3-cap-cue">Explore scope <span aria-hidden="true" className="h3-arrow">→</span></span>
                </span>
              </button>
            </li>
          ))}
        </InView>
      </div>
      <CapabilityDrawer capability={active} onClose={close} />
    </section>
  );
}
