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

// Interim hero: the storyboard as a 15 s loop of stills (groundwork →
// operations → production → people → experience), cross-fading with a slow
// push-in. Frames after the first load only once the one before is shown.
function StillSequence({ mobile, animate }) {
  const { frames, frameMs } = HERO_MEDIA;
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(1); // how many frames have been mounted

  useEffect(() => {
    if (!animate) return undefined;
    const t = setInterval(() => setIndex((i) => (i + 1) % frames.length), frameMs);
    return () => clearInterval(t);
  }, [animate, frames.length, frameMs]);

  useEffect(() => {
    if (animate) setLoaded((n) => Math.min(frames.length, Math.max(n, index + 2)));
  }, [index, animate, frames.length]);

  return (
    <div className="h3-hero-media" aria-hidden="true">
      {frames.slice(0, loaded).map((f, i) => (
        <img
          key={f.id}
          src={mobile ? f.mobile : f.desktop}
          alt=""
          className={`h3-hero-frame ${i === index ? 'is-active' : ''}`}
          style={{ objectPosition: f.focal }}
          width={mobile ? 800 : 1600}
          height={mobile ? 1100 : 900}
          decoding="async"
          fetchpriority={i === 0 ? 'high' : 'low'}
        />
      ))}
    </div>
  );
}

function HeroVideo({ mobile }) {
  const ref = useRef(null);
  const v = HERO_MEDIA.video;
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.muted = true;
    el.setAttribute('muted', '');
    const play = () => el.play().catch(() => {});
    play();
    window.addEventListener('touchstart', play, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', play);
  }, []);
  return (
    <div className="h3-hero-media" aria-hidden="true">
      <video
        ref={ref} className="h3-hero-frame is-active is-video" src={mobile ? v.mobile : v.desktop} poster={v.poster}
        autoPlay muted loop playsInline preload="metadata" disablePictureInPicture tabIndex={-1}
      />
    </div>
  );
}

export default function HomeHero() {
  const mobile = useIsMobile();
  const animate = useMotionAllowed();
  const h = HOME_HERO;

  return (
    <section className="h3-hero" aria-labelledby="h3-hero-title">
      {HERO_MEDIA.video && animate ? <HeroVideo mobile={mobile} /> : <StillSequence mobile={mobile} animate={animate} />}
      <div className="h3-hero-shade" aria-hidden="true" />
      <div className="h3-hero-content">
        <p className="h3-hero-eyebrow h3-in" style={{ '--d': '0ms' }}>{h.eyebrow}</p>
        <h1 id="h3-hero-title" className="h3-hero-title h3-in" style={{ '--d': '120ms' }}>{h.title}</h1>
        <p className="h3-hero-tagline h3-in" style={{ '--d': '220ms' }}>{h.tagline}</p>
        <p className="h3-hero-copy h3-in" style={{ '--d': '320ms' }}>{h.copy}</p>
        <div className="h3-in" style={{ '--d': '420ms' }}>
          <Link
            to={h.cta.to}
            className="h3-btn h3-btn--primary"
            onClick={() => track('homepage_explore_events_click', { source: 'home_hero' })}
          >
            {h.cta.label} <span aria-hidden="true" className="h3-arrow">→</span>
          </Link>
        </div>
      </div>
      <div className="h3-hero-cue" aria-hidden="true"><span /></div>
    </section>
  );
}
