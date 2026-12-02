import { HOME_FOUNDER } from '../../homeContent.js';
import { SHOW_DRAFTS } from '../../lib/drafts.js';
import InView from './InView.jsx';

// Photo is shown as-is (crop only); no retouching of the subject.
export default function FounderSection() {
  const f = HOME_FOUNDER;
  return (
    <section className="h3-section h3-founder-section" aria-labelledby="h3-founder-title">
      <InView className="h3-shell h3-founder" threshold={0.2}>
        <figure className="h3-founder-photo">
          <img
            src={f.photo} alt={f.photoAlt} width={f.photoW} height={f.photoH}
            loading="lazy" decoding="async" style={{ objectPosition: f.focal }}
          />
          {SHOW_DRAFTS && !f.exactPhotoConfirmed && (
            <figcaption className="h3-draft h3-draft--photo">Interim photo · awaiting the laptop-and-ball shoot image</figcaption>
          )}
        </figure>
        <div className="h3-founder-text">
          <h2 id="h3-founder-title" className="h3-h2 h3-stagger" style={{ '--i': 0 }}>{f.heading}</h2>
          <p className="h3-founder-name h3-stagger" style={{ '--i': 1 }}>{f.name}</p>
          <p className="h3-founder-role h3-stagger" style={{ '--i': 1 }}>{f.role}</p>
          {f.bio.map((para, i) => (
            <p key={i} className="h3-founder-bio h3-stagger" style={{ '--i': i + 2 }}>{para}</p>
          ))}
        </div>
      </InView>
    </section>
  );
}
