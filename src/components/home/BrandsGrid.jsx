import { HOME_BRANDS, BRAND_RELATIONSHIP_NOTE } from '../../homeContent.js';
import { SHOW_DRAFTS } from '../../lib/drafts.js';
import Reveal from '../Reveal.jsx';
import InView from './InView.jsx';

// Structured logo grid (no marquee): every mark stays visible and still.
// Logos keep their own colours on a light tile so no brand is recoloured.
export default function BrandsGrid() {
  const brands = HOME_BRANDS.filter((b) => b.approved || SHOW_DRAFTS).sort((a, b) => a.order - b.order);
  if (!brands.length) return null;
  return (
    <section className="h3-section h3-brands" aria-labelledby="h3-brands-title">
      <div className="h3-shell">
        <Reveal className="h3-head">
          <h2 id="h3-brands-title" className="h3-h2">BRANDS WE HAVE WORKED WITH</h2>
          <p className="h3-lede">{BRAND_RELATIONSHIP_NOTE}</p>
        </Reveal>
        <InView as="ul" className="h3-brand-grid">
          {brands.map((b, i) => (
            <li key={b.id} className="h3-brand h3-stagger" style={{ '--i': i % 5 }}>
              <img
                src={b.logo} alt={`${b.name} logo`} width={b.w || undefined} height={b.h || undefined}
                loading="lazy" decoding="async" style={{ maxWidth: b.size[0], maxHeight: b.size[1] }}
              />
              <span className="h3-brand-name">{b.name}</span>
            </li>
          ))}
        </InView>
      </div>
    </section>
  );
}
