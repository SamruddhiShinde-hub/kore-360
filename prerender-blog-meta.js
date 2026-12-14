// Runs after `vite build`. The site is a client-rendered SPA, so every URL
// is served dist/index.html with the homepage's <title>, description,
// canonical and sharing tags until React runs. Crawlers and link previews
// that don't execute JavaScript (WhatsApp, LinkedIn, Facebook, X) therefore
// saw homepage metadata on every blog post.
//
// For each data-driven article (src/pages/blog/articles.js with a card in
// src/blogData.js) this writes dist/blogs/<slug>/index.html: the same app
// shell, with that article's head metadata and JSON-LD baked in. Vercel
// serves the static file before the SPA rewrite in vercel.json applies; the
// page then boots exactly as before, and PageMeta takes over the tags.
//
// blogData.js is parsed as text (like generate-sitemap.js) because it also
// imports image assets a plain Node process can't resolve.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTICLES } from './src/pages/blog/articles.js';
import { SITE_URL, articleJsonLd, coverUrl, publishedDate } from './src/pages/blog/articleSeo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Optional argument: a different build output folder (for local test builds).
const DIST = path.resolve(__dirname, process.argv[2] || 'dist');

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function readPosts() {
  const src = fs.readFileSync(path.join(__dirname, 'src/blogData.js'), 'utf8');
  const body = src.match(/BLOG_POSTS\s*=\s*\[([\s\S]*)\];/)?.[1];
  if (!body) throw new Error('prerender-blog-meta: could not find BLOG_POSTS in src/blogData.js');
  const field = (entry, key) => {
    const m = entry.match(new RegExp(`\\b${key}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)")`));
    return m ? (m[1] ?? m[2]).replace(/\\(.)/g, '$1') : undefined;
  };
  return (body.match(/\{[^{}]*\}/g) || []).map((e) => ({
    slug: field(e, 'slug'),
    date: field(e, 'date'),
    published: field(e, 'published'),
    cover: field(e, 'cover'),
    coverAlt: field(e, 'coverAlt'),
  }));
}

function setTag(html, pattern, replacement, label, slug) {
  if (!pattern.test(html)) throw new Error(`prerender-blog-meta: ${label} not found in dist/index.html (${slug})`);
  return html.replace(pattern, replacement);
}

const shell = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
let count = 0;

for (const post of readPosts()) {
  const article = ARTICLES[post.slug];
  if (!article || !post.date) continue; // hand-written posts have their own pages

  const url = `${SITE_URL}/blogs/${post.slug}`;
  const image = coverUrl(post);
  const alt = post.coverAlt || '';
  const title = article.seoTitle;
  const desc = article.description;
  const meta = (attr, key) => new RegExp(`<meta ${attr}="${key.replace(/:/g, '\\:')}" content="[^"]*" />`);

  let html = shell;
  html = setTag(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, 'title', post.slug);
  html = setTag(html, meta('name', 'description'), `<meta name="description" content="${esc(desc)}" />`, 'description', post.slug);
  html = setTag(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${esc(url)}" />`, 'canonical', post.slug);
  html = setTag(html, meta('property', 'og:type'), `<meta property="og:type" content="article" />`, 'og:type', post.slug);
  html = setTag(html, meta('property', 'og:title'), `<meta property="og:title" content="${esc(title)}" />`, 'og:title', post.slug);
  html = setTag(html, meta('property', 'og:description'), `<meta property="og:description" content="${esc(desc)}" />`, 'og:description', post.slug);
  html = setTag(html, meta('property', 'og:url'), `<meta property="og:url" content="${esc(url)}" />`, 'og:url', post.slug);
  html = setTag(html, meta('property', 'og:image'), `<meta property="og:image" content="${esc(image)}" />`, 'og:image', post.slug);
  html = setTag(html, meta('property', 'og:image:secure_url'), `<meta property="og:image:secure_url" content="${esc(image)}" />`, 'og:image:secure_url', post.slug);
  if (post.cover?.endsWith('.webp')) {
    html = setTag(html, meta('property', 'og:image:type'), `<meta property="og:image:type" content="image/webp" />`, 'og:image:type', post.slug);
    html = setTag(html, meta('property', 'og:image:width'), `<meta property="og:image:width" content="1600" />`, 'og:image:width', post.slug);
    html = setTag(html, meta('property', 'og:image:height'), `<meta property="og:image:height" content="900" />`, 'og:image:height', post.slug);
  }
  html = setTag(html, meta('property', 'og:image:alt'), `<meta property="og:image:alt" content="${esc(alt)}" />`, 'og:image:alt', post.slug);
  html = setTag(html, meta('name', 'twitter:title'), `<meta name="twitter:title" content="${esc(title)}" />`, 'twitter:title', post.slug);
  html = setTag(html, meta('name', 'twitter:description'), `<meta name="twitter:description" content="${esc(desc)}" />`, 'twitter:description', post.slug);
  html = setTag(html, meta('name', 'twitter:image'), `<meta name="twitter:image" content="${esc(image)}" />`, 'twitter:image', post.slug);
  html = setTag(html, meta('name', 'twitter:image:alt'), `<meta name="twitter:image:alt" content="${esc(alt)}" />`, 'twitter:image:alt', post.slug);

  // JSON-LD can't contain a literal "</script"; escape "<" defensively.
  const ld = articleJsonLd(post.slug, post, article)
    .map((item) => `    <script type="application/ld+json" data-prerendered>${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`)
    .join('\n');
  const extra = `    <meta property="article:published_time" content="${esc(publishedDate(post))}" data-prerendered />\n${ld}\n`;
  html = setTag(html, /<\/head>/, `${extra}  </head>`, '</head>', post.slug);

  const dir = path.join(DIST, 'blogs', post.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  count += 1;
}

console.log(`prerender-blog-meta: wrote ${count} article head(s) under dist/blogs/.`);
