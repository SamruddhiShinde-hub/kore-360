import { useState } from 'react';
import { TESTIMONIALS, WRITTEN_TESTIMONIALS } from '../data.js';
import { track } from '../lib/analytics.js';
import '../reviews.css';

// Owner decision: every published review is open in full, in normal
// document flow, wherever reviews appear. No "read more", clipping, fades,
// accordions, carousels or "show all" gates. Order = the approved order in
// data.js. Video reviews are shown as a plain grid of play tiles (the video
// itself plays only when tapped).
export default function ReviewWall({ id = 'reviews', heading = 'What students say after their call', compact = false }) {
  const [activeVideo, setActiveVideo] = useState(null);
  return (
    <section id={id} className={`rw${compact ? ' rw--compact' : ''}`} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="rw-title">{heading}</h2>
      <p className="rw-count">{WRITTEN_TESTIMONIALS.length} written reviews, shown in full.</p>
      <ul className="rw-grid">
        {WRITTEN_TESTIMONIALS.map((t) => (
          <li key={t.name} className="rw-item">
            <blockquote className="rw-quote">&ldquo;{t.quote}&rdquo;</blockquote>
            <p className="rw-who"><strong>{t.name}</strong><span>{t.role}</span></p>
          </li>
        ))}
      </ul>
      {!compact && (
        <>
          <h3 className="rw-sub">Video reviews</h3>
          <ul className="rw-videos">
            {TESTIMONIALS.map((t, i) => (
              <li key={t.video}>
                <button type="button" onClick={() => { setActiveVideo(i); track('testimonial_play', { index: i }); }} aria-label={`Play video review: ${t.caption}`}>
                  <img src={t.poster} alt="" loading="lazy" decoding="async" width="300" height="400" />
                  <span className="rw-play" aria-hidden="true">▶</span>
                </button>
                <p className="rw-vcap">{t.caption}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {activeVideo !== null && (
        <div role="dialog" aria-modal="true" aria-label="Video review" className="rw-video-back" onClick={() => setActiveVideo(null)}>
          <div className="rw-video-box" onClick={(e) => e.stopPropagation()}>
            <video key={TESTIMONIALS[activeVideo].video} src={TESTIMONIALS[activeVideo].video} controls autoPlay playsInline />
            <button type="button" className="rw-video-x" onClick={() => setActiveVideo(null)} aria-label="Close video">×</button>
          </div>
        </div>
      )}
    </section>
  );
}
