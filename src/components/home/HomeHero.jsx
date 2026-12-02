import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HOME_HERO, HERO_MEDIA } from '../../homeContent.js';
import { usePrefersReducedMotion } from '../../lib/motion.js';
import { track } from '../../lib/analytics.js';

const MOBILE_QUERY = '(max-width: 768px)';

function useIsMobile() {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}

// Data-saver and reduced-motion visitors get the first still only.
function useMotionAllowed() {
  const reduced = usePrefersReducedMotion();
  const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData;
  return !reduced && !saveData;
}

// Muted, looping, inline. Phones get the separately framed 9:16 cut.
// React sets `muted` as a property, which some mobile browsers don't count
// for autoplay, so it's set explicitly; if autoplay is still blocked (iOS
// Low Power Mode) playback retries on the first touch and the poster shows.
function HeroVideo({ mobile }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.muted = true;
    el.setAttribute('muted', '');
    const play = () => el.play().catch(() => {});
    play();
    window.addEventListener('touchstart', play, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', play);
  }, [mobile]);
  return (
    <video
      ref={ref} key={mobile ? 'm' : 'd'} className="h3-hero-video"
      src={mobile ? HERO_MEDIA.mobile : HERO_MEDIA.desktop}
      poster={mobile ? HERO_MEDIA.posterMobile : HERO_MEDIA.poster}
      autoPlay muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden="true"
    />
  );
}

function HeroPoster({ mobile }) {
  return (
    <img
      className="h3-hero-video" src={mobile ? HERO_MEDIA.posterMobile : HERO_MEDIA.poster} alt="" aria-hidden="true"
      width={mobile ? 720 : 1440} height={mobile ? 1280 : 810} fetchpriority="high" decoding="async"
    />
  );
}

export default function HomeHero() {
  const mobile = useIsMobile();
  const animate = useMotionAllowed();
  const h = HOME_HERO;

  return (
    <section className="h3-hero" aria-labelledby="h3-hero-title">
      <div className="h3-hero-media">
        {animate ? <HeroVideo mobile={mobile} /> : <HeroPoster mobile={mobile} />}
      </div>
      <div className="h3-hero-shade" aria-hidden="true" />
      <div className="h3-hero-content">
        <div className="h3-hero-inner">
        <p className="h3-hero-eyebrow h3-in" style={{ '--d': '0ms' }}>{h.eyebrow}</p>
        {/* Exactly two lines, always: the font size is derived from the
            container width (home.css) so the longer line just fits. */}
        <h1 id="h3-hero-title" className="h3-hero-title">
          <span className="h3-hero-line h3-in" style={{ '--d': '100ms' }}>{h.titleLines[0]}</span>{' '}
          <span className="h3-hero-line h3-in" style={{ '--d': '190ms' }}>{h.titleLines[1]}</span>
        </h1>
        <p className="h3-hero-tagline h3-in" style={{ '--d': '300ms' }}>{h.tagline}</p>
        <p className="h3-hero-copy h3-in" style={{ '--d': '380ms' }}>{h.copy}</p>
        <div className="h3-in" style={{ '--d': '460ms' }}>
          <Link
            to={h.cta.to}
            className="h3-btn h3-btn--primary"
            onClick={() => track('homepage_explore_events_click', { source: 'home_hero' })}
          >
            {h.cta.label} <span aria-hidden="true" className="h3-arrow">→</span>
          </Link>
        </div>
        </div>
      </div>
      <div className="h3-hero-cue" aria-hidden="true"><span /></div>
    </section>
  );
}
