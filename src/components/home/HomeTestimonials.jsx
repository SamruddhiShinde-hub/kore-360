import { useEffect, useRef, useState } from 'react';
import { HOME_TESTIMONIALS } from '../../homeContent.js';
import { track } from '../../lib/analytics.js';
import Reveal from '../Reveal.jsx';
import InView from './InView.jsx';

function PlayIcon() {
  return <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>;
}

// Featured video (click to play, with sound only after that click) + two
// written testimonials. Visitors switch videos and page through written
// ones manually — nothing auto-advances. Non-featured videos aren't loaded
// until chosen (poster only).
export default function HomeTestimonials() {
  const { heading, videos, written } = HOME_TESTIMONIALS;
  const [vIndex, setVIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [page, setPage] = useState(0);
  const videoRef = useRef(null);
  const perPage = 2;
  const pages = Math.ceil(written.length / perPage);
  const featured = videos[vIndex];

  useEffect(() => { setPlaying(false); }, [vIndex]);
  useEffect(() => {
    if (playing) videoRef.current?.play().catch(() => setPlaying(false));
  }, [playing]);

  if (!videos.length && !written.length) return null;
  const shown = written.slice(page * perPage, page * perPage + perPage);

  return (
    <section className="h3-section h3-testimonials" aria-labelledby="h3-testimonials-title">
      <div className="h3-shell">
        <Reveal className="h3-head">
          <h2 id="h3-testimonials-title" className="h3-h2">{heading}</h2>
        </Reveal>
        <div className="h3-tm-layout">
          {featured && (
            <Reveal className="h3-tm-feature">
              <div className="h3-tm-frame">
                {playing ? (
                  <video
                    ref={videoRef} src={featured.video} poster={featured.poster} controls playsInline preload="auto"
                    className="h3-tm-video" aria-label={`Video testimonial: ${featured.caption}`}
                    onEnded={() => setPlaying(false)}
                  />
                ) : (
                  <button
                    type="button" className="h3-tm-poster"
                    onClick={() => { setPlaying(true); track('homepage_testimonial_play', { video: featured.id }); }}
                    aria-label={`Play video testimonial: ${featured.caption}`}
                  >
                    <img src={featured.poster} alt="" loading="lazy" decoding="async" />
                    <span className="h3-tm-play"><PlayIcon /></span>
                  </button>
                )}
              </div>
              <div className="h3-tm-meta">
                <p className="h3-tm-caption">“{featured.caption}”</p>
                <p className="h3-tm-context">{featured.context}</p>
              </div>
              {videos.length > 1 && (
                <div className="h3-tm-thumbs" role="group" aria-label="Choose a video testimonial">
                  {videos.map((v, i) => (
                    <button
                      key={v.id} type="button" className={`h3-tm-thumb ${i === vIndex ? 'is-active' : ''}`}
                      onClick={() => setVIndex(i)} aria-pressed={i === vIndex} aria-label={`Video ${i + 1}: ${v.caption}`}
                    >
                      <img src={v.poster} alt="" loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              )}
            </Reveal>
          )}

          {written.length > 0 && (
            <div className="h3-tm-side">
              <InView as="ul" className="h3-tm-quotes" key={page} aria-live="polite">
                {shown.map((t, i) => (
                  <li key={t.id} className="h3-tm-quote h3-stagger" style={{ '--i': i }}>
                    <blockquote>
                      <p>“{t.quote}”</p>
                      <footer>
                        <cite className="h3-tm-name">{t.name}</cite>
                        <span className="h3-tm-role">{t.role}</span>
                        <span className="h3-tm-context">{t.context}</span>
                      </footer>
                    </blockquote>
                  </li>
                ))}
              </InView>
              {pages > 1 && (
                <div className="h3-tm-pager">
                  <button type="button" className="h3-icon-btn" onClick={() => setPage((p) => (p - 1 + pages) % pages)} aria-label="Previous testimonials">←</button>
                  <span className="h3-tm-count" aria-hidden="true">{page + 1} / {pages}</span>
                  <button type="button" className="h3-icon-btn" onClick={() => setPage((p) => (p + 1) % pages)} aria-label="Next testimonials">→</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
