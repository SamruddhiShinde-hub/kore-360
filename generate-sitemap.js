// Regenerates public/sitemap.xml from the static route list below plus the
// blog posts that are live right now (blog-build.js). Runs as a `prebuild`
// step so the sitemap Vite copies into dist/ is always current — no manual
// edits needed when a page or blog post is added. Scheduled posts are left
// out until their publishAt time.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildBlog } from './blog-build.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Canonical host is www (the apex 308-redirects to it). Hardcoded rather
// than read from the SITE_URL env var — that var is set
// separately (and to a different domain) for the Razorpay callback URL.
const SITE_URL = 'https://www.kore360.in';

const STATIC_PAGES = [
  { path: '/', priority: '1.0' },
  { path: '/education', priority: '0.8' },
  { path: '/events', priority: '0.8' },
  { path: '/work', priority: '0.8' },
  { path: '/talent', priority: '0.8' },
  { path: '/about', priority: '0.6' },
  { path: '/blogs', priority: '0.7' },
  { path: '/contact', priority: '0.5' },
  { path: '/education/faq', priority: '0.5' },
  { path: '/privacy-policy', priority: '0.3' },
  { path: '/terms-and-conditions', priority: '0.3' },
  { path: '/refund-policy', priority: '0.3' },
  { path: '/digital-delivery-policy', priority: '0.3' },
  { path: '/cookie-policy', priority: '0.3' },
  { path: '/disclaimer', priority: '0.3' },
  { path: '/grievance-redressal', priority: '0.3' },
];

// lastmod: the later of go-live and last significant edit, as a plain date.
// It must never predate the page actually existing.
export async function readBlogPosts(now) {
  const { cards } = await buildBlog(now);
  return cards.map(({ slug, date, published, modified }) => ({
    slug,
    date: [date, published, modified].filter(Boolean).map((d) => d.slice(0, 10)).sort().at(-1),
  }));
}

function urlEntry({ loc, lastmod, priority }) {
  return [
    '  <url>',
    `    <loc>${loc}</loc>`,
    lastmod && `    <lastmod>${lastmod}</lastmod>`,
    priority && `    <priority>${priority}</priority>`,
    '  </url>',
  ].filter(Boolean).join('\n');
}

export async function generateSitemap() {
  const posts = await readBlogPosts();
  const latestPostDate = posts.reduce((latest, p) => (p.date > latest ? p.date : latest), '');

  const urls = [
    ...STATIC_PAGES.map((page) =>
      urlEntry({
        loc: `${SITE_URL}${page.path}`,
        priority: page.priority,
        lastmod: page.path === '/blogs' ? latestPostDate : undefined,
      })
    ),
    ...posts.map((post) =>
      urlEntry({
        loc: `${SITE_URL}/blogs/${post.slug}`,
        lastmod: post.date,
        priority: '0.7',
      })
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

  fs.writeFileSync(path.join(__dirname, 'public/sitemap.xml'), xml);
  console.log(`generate-sitemap: wrote public/sitemap.xml with ${STATIC_PAGES.length + posts.length} URLs.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await generateSitemap();
