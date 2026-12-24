import { Link } from 'react-router-dom';
import { BLOG_POSTS } from '../../blogData.js';
import { track } from '../../lib/analytics.js';

// Blog click events, all through track() so cookie consent is respected.
// `destination` is a path on this site; nothing personal is sent.
export function trackBlogClick(event, slug, { destination, placement, ctaType }) {
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  track(event, {
    article_slug: slug,
    article_title: post?.title,
    article_category: post?.topic === 'careers' ? 'Sports careers' : 'Planning events',
    ...(ctaType ? { cta_type: ctaType } : {}),
    destination,
    placement,
  });
}

// Wraps the article text and reports clicks on its internal links.
export function TrackedBody({ slug, children }) {
  const onClick = (e) => {
    const href = e.target.closest?.('a')?.getAttribute('href');
    if (href?.startsWith('/')) trackBlogClick('blog_internal_link_click', slug, { destination: href, placement: 'article_body' });
  };
  return <div className="blog-body" onClick={onClick}>{children}</div>;
}

// Internal link for the hand-written posts. A link to a scheduled article
// is plain text until that article is live.
export function BlogLink({ to, children }) {
  const slug = to.match(/^\/blogs\/([a-z0-9-]+)$/)?.[1];
  if (slug && !BLOG_POSTS.some((p) => p.slug === slug)) return children;
  return <Link to={to} className="blog-link">{children}</Link>;
}
