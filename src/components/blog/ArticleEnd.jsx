import { Link } from 'react-router-dom';
import { ENDS, READING_MINUTES } from 'virtual:blog-articles';
import { BLOG_POSTS } from '../../blogData.js';
import { CTA_TYPES } from '../../pages/blog/articleEnds.js';
import Reveal from '../Reveal.jsx';
import { trackBlogClick } from './blogTracking.jsx';

// Closes every blog article: one call to action, then three related
// articles. Copy and choices live in pages/blog/articleEnds.js.
export default function ArticleEnd({ slug }) {
  const end = ENDS[slug];
  if (!end) return null;
  const cta = CTA_TYPES[end.ctaType];
  const related = end.related.map((s) => BLOG_POSTS.find((p) => p.slug === s)).filter(Boolean);

  return (
    <>
      <Reveal>
        <section className="blog-cta" aria-labelledby="blog-cta-heading">
          <h2 id="blog-cta-heading">{end.heading}</h2>
          <p>{end.text}</p>
          <Link to={cta.to} className="btn-accent blog-cta-btn" onClick={() => trackBlogClick(cta.event, slug, { destination: cta.to, placement: 'article_end', ctaType: end.ctaType })}>
            {end.label} <span aria-hidden="true">→</span>
          </Link>
          <small>Career guidance for people entering the industry. It does not guarantee admissions, internships, jobs or placement.</small>
        </section>
      </Reveal>

      {related.length > 0 && (
        <section className="blog-related" aria-labelledby="blog-related-heading">
          <h2 id="blog-related-heading">Related articles</h2>
          <ul>
            {related.map((r) => (
              <li key={r.slug}>
                <Link to={`/blogs/${r.slug}`} onClick={() => trackBlogClick('blog_related_article_click', slug, { destination: `/blogs/${r.slug}`, placement: 'related_articles' })}>
                  <img src={r.cover} alt="" width="1600" height="900" loading="lazy" decoding="async" />
                  <span className="blog-related-text">
                    <span className="bl-topic-tag">{r.topic === 'careers' ? 'Sports careers' : 'Planning events'}</span>
                    <strong>{r.title}</strong>
                    {READING_MINUTES[r.slug] && <span className="blog-related-time">{READING_MINUTES[r.slug]} min read</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
