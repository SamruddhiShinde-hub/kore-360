import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta.jsx';
import { track } from '../lib/analytics.js';
import { usePrefersReducedMotion } from '../lib/motion.js';
import { WorkSpread, ServiceSelector, ProcessScroller, FinalEnquiry } from '../components/CompanySections.jsx';
import { openEventEnquiry } from '../components/GlobalEnquiry.jsx';
import { XmasSeasonalCard } from '../components/Xmas.jsx';
import ART from '../revampAssets.json';

// Served from public/home/ (not hashed src/assets imports) so index.html can
// preload the hero poster by a stable URL. The hero videos are silent
// (audio track removed) 10-second H.264 loops — 720p for desktop, 480p for
// phones — and the poster is the first frame.
const HERO_VIDEO_DESKTOP = '/home/hero-desktop-v2.mp4';
const HERO_VIDEO_MOBILE = '/home/hero-mobile-v2.mp4';
const HERO_POSTER = '/home/hero-poster.webp';

function Arrow() {
  return <span aria-hidden="true" className="hx-arrow">→</span>;
}


// Data-saver connections and reduced-motion visitors get the still poster
// only; the headline and CTAs are plain HTML either way, so the first
// screen works before (or without) the video.
function useHeroVideo() {
  const reduced = usePrefersReducedMotion();
  const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData;
  return !reduced && !saveData;
}

function HomeHero({ onEnquire }) {
  const videoRef = useRef(null);
  const playVideo = useHeroVideo();
  // <video> has no media-query <source> support everywhere, so pick the file
  // once on mount — phones get the lighter 480p encode.
  const [src] = useState(() => (window.matchMedia('(max-width: 768px)').matches ? HERO_VIDEO_MOBILE : HERO_VIDEO_DESKTOP));

  // React sets `muted` as a property rather than an attribute, which some
  // mobile browsers don't count as muted for autoplay — set it explicitly and
  // kick off playback. If autoplay is still blocked (e.g. iOS Low Power Mode),
  // retry on the visitor's first touch; the poster shows until then.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    v.muted = true;
    v.setAttribute('muted', '');
    const tryPlay = () => v.play().catch(() => {});
    tryPlay();
    window.addEventListener('touchstart', tryPlay, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', tryPlay);
  }, [playVideo]);

  return (
    <section className="hx-hero" aria-labelledby="hx-hero-title">
      {playVideo ? (
        <video
          ref={videoRef} className="hx-hero-img" src={src} poster={HERO_POSTER}
          autoPlay muted loop playsInline preload="auto" disablePictureInPicture
          aria-hidden="true" tabIndex={-1}
        />
      ) : (
        <img className="hx-hero-img" src={HERO_POSTER} alt="" aria-hidden="true" fetchpriority="high" decoding="async" width="1280" height="720" />
      )}
      <div className="hx-hero-shade" aria-hidden="true" />
      <div className="hx-hero-content">
        <h1 id="hx-hero-title" className="hx-hero-title">
          <span className="hx-hero-line">Live events,</span>
          <span className="hx-hero-line hx-hero-title-accent">from brief to show day.</span>
        </h1>
        <ul className="hm-offerings" aria-label="What KORE 360 delivers">
          <li>Sports leagues</li><li>Corporate events</li><li>Brand experiences</li>
        </ul>
        <div className="hx-ctas">
          <button type="button" className="hx-btn hx-btn--primary" onClick={() => onEnquire(undefined, 'home_hero')} aria-haspopup="dialog">Tell us about your event <Arrow /></button>
          <Link to="/work" className="hx-btn hx-btn--ghost" onClick={() => track('select_content', { content_type: 'cta', item_id: 'work', placement: 'home_hero' })}>See our work</Link>
        </div>
        <Link to="/education" className="hx-careers-link" onClick={() => track('select_content', { content_type: 'cta', item_id: 'education', placement: 'home_hero' })}>Looking for a career in sport? Explore Education →</Link>
      </div>
    </section>
  );
}

export default function Home() {
  const openEvent = useCallback((service, source = 'homepage') => {
    openEventEnquiry({ service, source });
  }, []);

  return (
    <div className="home">
      <PageMeta
        fullTitle="KORE 360 | Sports & Event Management Company"
        description="KORE 360 plans and delivers sports leagues, corporate events and brand experiences, from brief to show day."
        path="/"
      />
      <HomeHero onEnquire={openEvent} />
      <WorkSpread intro="What was actually handled, and by whom. Founder experience and KORE 360 projects are labelled separately." />
      <ServiceSelector />
      <ProcessScroller dims={{ desktop: ART['assets/desktop/event-planning-desk.webp'], mobile: ART['assets/mobile/event-planning-desk.webp'] }} />
      <div className="rv-ivory hm-season"><div className="rv-wrap"><XmasSeasonalCard placement="home" /></div></div>
      <FinalEnquiry source="home_final" />
    </div>
  );
}
