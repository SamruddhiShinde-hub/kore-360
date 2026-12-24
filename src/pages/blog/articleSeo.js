// Structured data and sharing details for the data-driven blog articles.
// Plain JS (no JSX, no asset imports) so both Article.jsx and the build-time
// prerender-blog-meta.js script produce exactly the same metadata.

// www is the canonical host (the apex 308-redirects to it).
export const SITE_URL = 'https://www.kore360.in';
export const ASSET_ORIGIN = SITE_URL;
export const AUTHOR = 'KORE 360 Editorial Team';

// `date` is the editorial date shown to readers; `published` (when later)
// is when the page actually went live, which structured data must report.
export function publishedDate(post) {
  return post.published && post.published > post.date ? post.published : post.date;
}

// `modified` is the last significant edit after publication, if any.
export function modifiedDate(post) {
  const published = publishedDate(post);
  return post.modified && post.modified > published.slice(0, 10) ? post.modified : published;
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
      dateModified: modifiedDate(post),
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
