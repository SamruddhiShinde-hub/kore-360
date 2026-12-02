import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HOME_HERO, HERO_MEDIA } from '../../homeContent.js';
import { usePrefersReducedMotion } from '../../lib/motion.js';
import { track } from '../../lib/analytics.js';
import { whatsappHref } from '../WhatsAppCta.jsx';

const HERO_WA_MESSAGE = "Hi KORE 360 team, I'm planning an event and would like to discuss it.";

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
        {/* Two intentional lines on desktop; phones may wrap naturally. */}
        <h1 id="h3-hero-title" className="h3-hero-title">
          <span className="h3-hero-line h3-in" style={{ '--d': '100ms' }}>{h.titleLines[0]}</span>{' '}
          <span className="h3-hero-line h3-in" style={{ '--d': '190ms' }}>{h.titleLines[1]}</span>
        </h1>
        <p className="h3-hero-tagline h3-in" style={{ '--d': '300ms' }}>{h.tagline}</p>
        <p className="h3-hero-copy h3-in" style={{ '--d': '380ms' }}>{h.copy}</p>
        <div className="h3-hero-ctas h3-in" style={{ '--d': '460ms' }}>
          <a
            href={whatsappHref(HERO_WA_MESSAGE)} target="_blank" rel="noopener noreferrer"
            className="h3-btn h3-btn--primary"
            onClick={() => track('whatsapp_hero_click', { source: 'home_hero' })}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm5.79 14.06c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.28-.68-2.78-1.1-4.54-3.95-4.68-4.13-.13-.18-1.12-1.49-1.12-2.85 0-1.35.71-2.02.96-2.29.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.48.24.56.8 1.94.87 2.08.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.28-.12.56.16.27.71 1.17 1.53 1.9 1.05.93 1.93 1.22 2.21 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.34Z" /></svg>
            Chat With Us<span className="sr-only"> on WhatsApp (opens WhatsApp)</span>
          </a>
          <Link
            to={h.cta.to}
            className="h3-btn h3-btn--outline"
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
