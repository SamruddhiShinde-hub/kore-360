import { Fragment } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Reveal from '../../components/Reveal.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import PageMeta from '../../components/PageMeta.jsx';
import { BLOG_POSTS } from '../../blogData.js';
import { track } from '../../lib/analytics.js';
import { ARTICLES } from './articles.js';
import { AUTHOR, articleJsonLd, coverUrl, publishedDate } from './articleSeo.js';

// Renders the data-driven posts in articles.js at /blogs/:slug, styled to
// match the hand-written posts beside it. Unknown slugs go back to /blogs.

const pStyle = { fontSize: '17px', lineHeight: 1.7, color: 'var(--text)', margin: '0 0 22px' };
const h2Style = { fontWeight: 800, fontSize: 'clamp(22px,2.8vw,28px)', letterSpacing: '-0.01em', margin: '44px 0 18px' };
const h3Style = { fontWeight: 800, fontSize: '19px', lineHeight: 1.35, margin: '28px 0 10px' };
const listStyle = { ...pStyle, paddingLeft: '22px' };
const liStyle = { marginBottom: '8px' };

const linkStyle = { color: 'var(--kore-orange-text)', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: '3px' };
const tableWrap = { overflowX: 'auto', WebkitOverflowScrolling: 'touch', margin: '0 0 26px', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '12px' };
const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: '15.5px', lineHeight: 1.5 };
const thStyle = { textAlign: 'left', verticalAlign: 'bottom', fontWeight: 800, padding: '12px 14px', background: 'rgba(var(--border-rgb),0.05)', borderBottom: '1px solid rgba(var(--border-rgb),0.14)' };
const tdStyle = { textAlign: 'left', verticalAlign: 'top', padding: '11px 14px', overflowWrap: 'break-word', borderTop: '1px solid rgba(var(--border-rgb),0.08)', color: 'var(--text)' };

function bold(text, key) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (
    part.startsWith('**') ? <strong key={`${key}-${i}`}>{part.slice(2, -2)}</strong> : <Fragment key={`${key}-${i}`}>{part}</Fragment>
  ));
}

// **bold** and [anchor](/internal-path). Links render as real <a href>
// (react-router <Link>) so they are crawlable without JavaScript events.
function inline(text) {
  return text.split(/(\[[^\]]+\]\(\/[^)\s]*\))/g).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\((\/[^)\s]*)\)$/);
    return m ? <Link key={i} to={m[2]} style={linkStyle}>{bold(m[1], i)}</Link> : <Fragment key={i}>{bold(part, i)}</Fragment>;
  });
}

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function renderTable(lines, key) {
  const [head, , ...rows] = lines;
  return (
    <div key={key} style={tableWrap} role="region" aria-label={`Table: ${cells(head).join(' and ')}`} tabIndex={0}>
      <table style={tableStyle}>
        <thead><tr>{cells(head).map((c, j) => <th key={j} scope="col" style={thStyle}>{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((r, j) => <tr key={j}>{cells(r).map((c, k) => <td key={k} style={tdStyle}>{inline(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

// ~200 words a minute, rounded up.
function readingMinutes(body) {
  const words = body
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^[\s|:-]+$/gm, ' ')
    .replace(/[#*|]/g, ' ')
    .split(/\s+/).filter((w) => /\w/.test(w)).length;
  return Math.max(1, Math.ceil(words / 200));
}

const formatDate = (iso) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

function renderBody(body) {
  return body.split(/\n{2,}/).map((block, i) => {
    const lines = block.split('\n');
    if (block.startsWith('## ')) return <h2 key={i} style={h2Style}>{inline(block.slice(3))}</h2>;
    if (block.startsWith('### ')) return <h3 key={i} style={h3Style}>{inline(block.slice(4))}</h3>;
    if (lines.length > 2 && lines.every((l) => l.trim().startsWith('|')) && /^\|?[\s:|-]+\|?$/.test(lines[1].trim())) return renderTable(lines, i);
    if (lines.every((l) => l.startsWith('- '))) {
      return <ul key={i} style={listStyle}>{lines.map((l, j) => <li key={j} style={liStyle}>{inline(l.slice(2))}</li>)}</ul>;
    }
    if (lines.every((l) => /^\d+\. /.test(l))) {
      return <ol key={i} style={listStyle}>{lines.map((l, j) => <li key={j} style={liStyle}>{inline(l.replace(/^\d+\. /, ''))}</li>)}</ol>;
    }
    return <p key={i} style={pStyle}>{inline(block)}</p>;
  });
}

const ctaBox = { marginTop: '52px', background: 'rgba(var(--border-rgb),0.035)', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '16px', padding: '40px 34px', textAlign: 'center' };
const btn = { display: 'inline-flex', alignItems: 'center', fontSize: '16px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', padding: '15px 26px', borderRadius: '8px', textDecoration: 'none' };
const btnGhost = { ...btn, background: 'transparent', color: 'var(--text)', border: '1px solid rgba(var(--border-rgb),0.3)' };

function Cta({ kind, cta, slug }) {
  const onClick = (type, position) => () => track('blog_cta_click', { article_slug: slug, cta_type: type, cta_position: position });
  if (cta) {
    return (
      <Reveal style={ctaBox}>
        <p style={{ fontWeight: 900, letterSpacing: '-0.01em', lineHeight: 1.25, fontSize: 'clamp(22px,3vw,30px)', margin: '0 0 18px' }}>{cta.heading}</p>
        <p style={{ fontSize: '15.5px', lineHeight: 1.65, color: 'var(--text-muted)', maxWidth: '560px', margin: '0 auto 28px' }}>{cta.text}</p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to={cta.primary.to} className="btn-accent" style={btn} onClick={onClick(cta.primary.type, 'end_primary')}>{cta.primary.label} →</Link>
          {cta.secondary && <Link to={cta.secondary.to} style={btnGhost} onClick={onClick(cta.secondary.type, 'end_secondary')}>{cta.secondary.label}</Link>}
        </div>
        <p style={{ fontSize: '12.5px', color: 'var(--text-faint)', margin: '22px 0 0' }}>
          These are educational guidance products. They do not guarantee admissions, internships, jobs or placement.
        </p>
      </Reveal>
    );
  }
  if (kind === 'careers') {
    return (
      <Reveal style={ctaBox}>
        <p style={{ fontWeight: 900, letterSpacing: '-0.01em', lineHeight: 1.25, fontSize: 'clamp(22px,3vw,30px)', margin: '0 0 18px' }}>Find your route into sport.</p>
        <p style={{ fontSize: '15.5px', lineHeight: 1.65, color: 'var(--text-muted)', maxWidth: '560px', margin: '0 auto 28px' }}>
          Start with the Behind the Field e-book, or book a 1:1 clarity call to discuss your background and possible next steps.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/education/ebook" className="btn-accent" style={btn}>Get the e-book →</Link>
          <Link to="/education/clarity-call" style={btnGhost}>Book a clarity call</Link>
        </div>
        <p style={{ fontSize: '12.5px', color: 'var(--text-faint)', margin: '22px 0 0' }}>
          These are educational guidance products. They do not guarantee admissions, internships, jobs or placement.
        </p>
      </Reveal>
    );
  }
  return (
    <Reveal style={ctaBox}>
      <p style={{ fontWeight: 900, letterSpacing: '-0.01em', lineHeight: 1.25, fontSize: 'clamp(22px,3vw,30px)', margin: '0 0 18px' }}>Have an event brief?</p>
      <p style={{ fontSize: '15.5px', lineHeight: 1.65, color: 'var(--text-muted)', maxWidth: '560px', margin: '0 auto 28px' }}>
        Share your location, tentative dates, participant count and format with KORE 360, and we'll look at the scope with you.
      </p>
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/contact" className="btn-accent" style={btn}>Tell us about your event →</Link>
        <Link to="/events" style={btnGhost}>Explore KORE 360 Events</Link>
      </div>
    </Reveal>
  );
}

export default function Article() {
  const { slug } = useParams();
  const article = ARTICLES[slug];
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!article || !post) return <Navigate to="/blogs" replace />;

  const path = `/blogs/${slug}`;
  const published = publishedDate(post);
  const minutes = readingMinutes(article.body);
  const jsonLd = articleJsonLd(slug, post, article);
  const related = article.related.map((s) => BLOG_POSTS.find((p) => p.slug === s)).filter(Boolean);
  const dateLabel = formatDate(post.date);
  const topicLabel = post.topic === 'careers' ? 'Sports careers' : 'Planning events';

  return (
    <>
      <PageMeta key={slug} fullTitle={article.seoTitle} description={article.description} path={path} type="article" jsonLd={jsonLd} image={post.cover.startsWith('/') ? coverUrl(post) : undefined} imageAlt={post.coverAlt} publishedTime={published} />
      <PageHeader eyebrow="BLOG" title={article.title} intro={post.subtitle} bgImage={post.cover} bgImageMobile={post.cover} />

      <article style={{ maxWidth: '760px', margin: '0 auto', padding: '56px 32px 40px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '13px', color: 'var(--text-faint)', marginBottom: '28px' }}>
          <Link to="/" style={{ color: 'var(--text-faint)' }}>Home</Link>
          <span style={{ margin: '0 8px' }}>/</span>
          <Link to="/blogs" style={{ color: 'var(--text-faint)' }}>Blog</Link>
          <span style={{ margin: '0 8px' }}>/</span>
          <span style={{ color: 'var(--text-muted)' }}>{article.title}</span>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '13.5px', color: 'var(--text-faint)', marginBottom: '32px', paddingBottom: '28px', borderBottom: '1px solid rgba(var(--border-rgb),0.1)' }}>
          <span style={{ fontWeight: 700, color: 'var(--text)' }}>{topicLabel}</span>
          <span>·</span>
          <span>{AUTHOR}</span>
          <span>·</span>
          <time dateTime={post.date}>{dateLabel}</time>
          <span>·</span>
          <span>{minutes} min read</span>
          {published !== post.date && (
            <span style={{ flexBasis: '100%', fontSize: '12.5px' }}>Editorial date {dateLabel}; first published online <time dateTime={published}>{formatDate(published)}</time>.</span>
          )}
        </div>

        <figure style={{ margin: '0 0 36px' }}>
          <img src={post.cover} alt={post.coverAlt} width="1600" height="900" loading="lazy" decoding="async" style={{ width: '100%', height: 'auto', aspectRatio: '16/9', objectFit: 'cover', borderRadius: '12px', display: 'block' }} />
        </figure>

        <div>{renderBody(article.body)}</div>

        <Cta kind={article.kind} cta={article.cta} slug={slug} />

        {related.length > 0 && (
          <nav aria-label="Related articles" style={{ marginTop: '44px' }}>
            <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.14em', color: 'var(--text-faint)', marginBottom: '14px' }}>KEEP READING</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {related.map((r) => (
                <li key={r.slug}><Link to={`/blogs/${r.slug}`} style={{ fontWeight: 700, color: 'var(--kore-orange-text)' }}>{r.title} →</Link></li>
              ))}
            </ul>
          </nav>
        )}
      </article>
    </>
  );
}
