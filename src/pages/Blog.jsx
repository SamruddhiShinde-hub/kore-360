import { Link, useSearchParams } from 'react-router-dom';
import { BLOG_POSTS } from '../blogData.js';
import { ARTICLES } from './blog/articles.js';
import { readingMinutes } from './blog/Article.jsx';
import '../blog.css';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';

const TOPICS = [
  { id: 'events', label: 'Planning events' },
  { id: 'careers', label: 'Sports careers' },
];

// Category, author, date and (where the text is in articles.js) reading time.
function metaLine(post) {
  const date = new Date(`${post.date}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const body = ARTICLES[post.slug]?.body;
  return [post.author, date, body ? `${readingMinutes(body)} min read` : null].filter(Boolean).join(' · ');
}

export default function Blog() {
  const [params] = useSearchParams();
  const topic = TOPICS.find((t) => t.id === params.get('topic'));
  const posts = topic ? BLOG_POSTS.filter((p) => p.topic === topic.id) : BLOG_POSTS;
  const [featured, ...rest] = posts;

  return (
    <>
      <PageMeta
        title="Blog"
        description="Ground-level stories on how sport is actually run — match days, events and careers, written by the people who've run it, not watched it."
        path="/blogs"
      />
      <PageHeader
        eyebrow="BLOG"
        title="Stories from the ground"
        intro="What actually happens behind the matches, events and careers we talk about — written by the people who've run it, not watched it from the stands."
      />
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '48px 32px 96px' }}>
        <nav className="wk-filters bl-topics" aria-label="Filter articles by topic">
          <Link to="/blogs" className={`wk-filter${!topic ? ' is-active' : ''}`} aria-current={!topic ? 'page' : undefined} preventScrollReset>All articles</Link>
          {TOPICS.map((t) => (
            <Link key={t.id} to={`/blogs?topic=${t.id}`} className={`wk-filter${topic?.id === t.id ? ' is-active' : ''}`} aria-current={topic?.id === t.id ? 'page' : undefined} preventScrollReset>{t.label}</Link>
          ))}
        </nav>

        {topic?.id === 'events' && (
          <div className="bl-events-note">
            <p>Planning an event? See what KORE 360 delivers, from décor and production to league operations.</p>
            <div className="bl-events-links">
              <Link to="/events#services" className="hx-link">Event services <span aria-hidden="true" className="hx-arrow">→</span></Link>
              <Link to="/work" className="hx-link">Our work <span aria-hidden="true" className="hx-arrow">→</span></Link>
            </div>
          </div>
        )}

        {featured && (
          <Link to={`/blogs/${featured.slug}`} className="bl-featured">
            <span className="bl-featured-img"><img src={featured.cover} alt="" width="1200" height="675" decoding="async" /></span>
            <span>
              <span className="bl-featured-tag">Featured · {TOPICS.find((t) => t.id === featured.topic)?.label}</span>
              <h2 className="bl-featured-title">{featured.title}</h2>
              {featured.subtitle && <p className="bl-featured-sub">{featured.subtitle}</p>}
              <span className="bl-featured-meta">{metaLine(featured)}</span>
            </span>
          </Link>
        )}

        <ul className="bl-grid">
          {rest.map((post) => (
            <li key={post.slug}>
              <Link to={`/blogs/${post.slug}`} className="bl-card">
                <span className="bl-card-img">{post.cover && <img src={post.cover} alt="" width="640" height="360" loading="lazy" decoding="async" />}</span>
                <span className="bl-card-body">
                  <span className="bl-topic-tag">{TOPICS.find((t) => t.id === post.topic)?.label}</span>
                  <h2 className="bl-card-title">{post.title}</h2>
                  <span className="bl-card-meta">{metaLine(post)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
