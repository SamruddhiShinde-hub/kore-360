// Structured data and sharing details for the data-driven blog articles.
// Plain JS (no JSX, no asset imports) so both Article.jsx and the build-time
// prerender-blog-meta.js script produce exactly the same metadata.

export const SITE_URL = 'https://kore360.in';
// The apex 308-redirects to www, so images are referenced at www directly
// (matching index.html's default og:image) to avoid a redirect hop.
export const ASSET_ORIGIN = 'https://www.kore360.in';
export const AUTHOR = 'KORE 360 Editorial Team';

// `date` is the editorial date shown to readers; `published` (when later)
// is when the page actually went live, which structured data must report.
export function publishedDate(post) {
  return post.published && post.published > post.date ? post.published : post.date;
}

export function coverUrl(post) {
  return post.cover && post.cover.startsWith('/') ? `${ASSET_ORIGIN}${post.cover}` : `${ASSET_ORIGIN}/og/kore360-hero-2026.jpg`;
}

export function articleJsonLd(slug, post, article) {
  const url = `${SITE_URL}/blogs/${slug}`;
  const published = publishedDate(post);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: article.title,
      description: article.description,
      image: coverUrl(post),
      datePublished: published,
      dateModified: published,
      inLanguage: 'en',
      author: { '@type': 'Organization', name: AUTHOR, url: `${SITE_URL}/about` },
      publisher: { '@type': 'Organization', name: 'KORE 360', logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.png` } },
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      keywords: article.keywords,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blogs` },
        { '@type': 'ListItem', position: 3, name: article.title, item: url },
      ],
    },
  ];
}
