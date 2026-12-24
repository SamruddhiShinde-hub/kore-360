import { Fragment } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ARTICLES, READING_MINUTES } from 'virtual:blog-articles';
import PageHeader from '../../components/PageHeader.jsx';
import PageMeta from '../../components/PageMeta.jsx';
import { BLOG_POSTS } from '../../blogData.js';
import ArticleEnd from '../../components/blog/ArticleEnd.jsx';
import { FencedBlock } from '../../components/blog/ArticleBlocks.jsx';
import { TrackedBody } from '../../components/blog/blogTracking.jsx';
import { AUTHOR, articleJsonLd, coverUrl, publishedDate } from './articleSeo.js';

// Renders the data-driven posts (articles.js and posts/) at /blogs/:slug,
// styled to match the hand-written posts beside it. Unknown slugs, including
// scheduled posts that aren't live yet, go back to /blogs.

const pStyle = { fontSize: '17px', lineHeight: 1.7, color: 'var(--text)', margin: '0 0 22px' };
const h2Style = { fontWeight: 800, fontSize: 'clamp(22px,2.8vw,28px)', letterSpacing: '-0.01em', margin: '44px 0 18px' };
const h3Style = { fontWeight: 800, fontSize: '19px', lineHeight: 1.35, margin: '28px 0 10px' };
const listStyle = { ...pStyle, paddingLeft: '22px' };
const liStyle = { marginBottom: '8px' };

const tableWrap = { overflowX: 'auto', WebkitOverflowScrolling: 'touch', margin: '0 0 26px', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '12px' };
const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: '15.5px', lineHeight: 1.5 };
const thStyle = { textAlign: 'left', verticalAlign: 'bottom', fontWeight: 800, padding: '12px 14px', background: 'rgba(var(--border-rgb),0.05)', borderBottom: '1px solid rgba(var(--border-rgb),0.14)' };
const tdStyle = { textAlign: 'left', verticalAlign: 'top', padding: '11px 14px', overflowWrap: 'break-word', borderTop: '1px solid rgba(var(--border-rgb),0.08)', color: 'var(--text)' };

function bold(text, key) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (
    part.startsWith('**') ? <strong key={`${key}-${i}`}>{part.slice(2, -2)}</strong> : <Fragment key={`${key}-${i}`}>{part}</Fragment>
  ));
}

// **bold**, [anchor](/internal-path) and [source](https://…). Internal links
// render as real <a href> (react-router <Link>) so they are crawlable.
function inline(text) {
  return text.split(/(\[[^\]]+\]\((?:\/|https:\/\/)[^)\s]*\))/g).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (!m) return <Fragment key={i}>{bold(part, i)}</Fragment>;
    if (m[2].startsWith('/')) return <Link key={i} to={m[2]} className="blog-link">{bold(m[1], i)}</Link>;
    return <a key={i} href={m[2]} className="blog-link" target="_blank" rel="noopener noreferrer">{bold(m[1], i)}</a>;
  });
}

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function renderTable(lines, key) {
  const [head, , ...rows] = lines;
  const cols = cells(head).length;
  return (
    <div key={key} style={tableWrap} role="region" aria-label={`Table: ${cells(head).join(' and ')}`} tabIndex={0}>
      <table style={cols > 3 ? { ...tableStyle, minWidth: `${cols * 150}px` } : tableStyle}>
        <thead><tr>{cells(head).map((c, j) => <th key={j} scope="col" style={thStyle}>{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((r, j) => <tr key={j}>{cells(r).map((c, k) => <td key={k} style={tdStyle}>{inline(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const formatDate = (iso) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

// Fenced blocks (:::type Title … :::) can hold blank lines, so they are
// lifted out before the rest is split into paragraphs.
function renderBody(body) {
  return body.split(/^(:::[a-z]+ [^\n]+\n[\s\S]*?\n:::)$/m).map((chunk, i) => {
    const m = chunk.match(/^:::([a-z]+) ([^\n]+)\n([\s\S]*)\n:::$/);
    return m
      ? <FencedBlock key={i} type={m[1]} title={m[2]} content={m[3]} inline={inline} renderBody={renderBody} />
      : <Fragment key={i}>{renderBlocks(chunk.trim())}</Fragment>;
  });
}

function renderBlocks(text) {
  if (!text) return null;
  return text.split(/\n{2,}/).map((block, i) => {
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

export default function Article() {
  const { slug } = useParams();
  const article = ARTICLES[slug];
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!article || !post) return <Navigate to="/blogs" replace />;

  const path = `/blogs/${slug}`;
  const published = publishedDate(post);
  const minutes = READING_MINUTES[slug];
  const jsonLd = articleJsonLd(slug, post, article);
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
          {published.slice(0, 10) !== post.date && (
            <span style={{ flexBasis: '100%', fontSize: '12.5px' }}>Editorial date {dateLabel}; first published online <time dateTime={published}>{formatDate(published.slice(0, 10))}</time>.</span>
          )}
        </div>

        <figure style={{ margin: '0 0 36px' }}>
          <img src={post.cover} alt={post.coverAlt} width="1600" height="900" loading="lazy" decoding="async" style={{ width: '100%', height: 'auto', aspectRatio: '16/9', objectFit: 'cover', borderRadius: '12px', display: 'block' }} />
        </figure>

        <TrackedBody slug={slug}>{renderBody(article.body)}</TrackedBody>

        <ArticleEnd slug={slug} />
      </article>
    </>
  );
}
