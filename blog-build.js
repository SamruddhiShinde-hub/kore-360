// ============================================================
//  Blog build module: the one place that decides what is live.
//
//  Scheduled articles live in src/pages/blog/posts/<slug>.js, each with a
//  `publishAt` time (ISO, +05:30). The site is a static build, so a post
//  becomes public only when a build runs at or after its publishAt. The
//  workflow in .github/workflows/publish-scheduled-posts.yml triggers that
//  build (see publish-due-posts.js).
//
//  Until then a post is left out of everything a build produces: the JS
//  bundle, /blogs, its own route, related articles, sitemap and static heads.
//  Links that point at it are unlinked, and paragraphs marked for it are
//  dropped, so they switch on by themselves once it is live:
//
//    [anchor](/blogs/slug)     plain text until `slug` is live
//    {if slug} A paragraph.    left out until `slug` is live
//
//  Used by vite.config.js (as `virtual:blog-*`), generate-sitemap.js,
//  prerender-blog-meta.js, publish-due-posts.js and tests/blog.test.js.
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const POSTS_DIR = path.join(ROOT, 'src/pages/blog/posts');

// BLOG_NOW previews another moment locally, e.g.
//   BLOG_NOW=2027-01-01T00:00:00+05:30 npm run dev
// It is ignored on Vercel so it can never publish something early.
export function blogNow() {
  const override = process.env.BLOG_NOW;
  if (override && !process.env.VERCEL) {
    const t = Date.parse(override);
    if (Number.isNaN(t)) throw new Error(`blog-build: BLOG_NOW is not a valid date: ${override}`);
    return t;
  }
  return Date.now();
}

// A fresh query per file version lets the dev server pick up edits.
const load = (file) => import(`${pathToFileURL(file).href}?v=${fs.statSync(file).mtimeMs}`);

// Cards of the always-live posts. Parsed as text (not imported) because
// blogData.js also imports image assets a plain Node process can't resolve.
export function readBaseCards() {
  const src = fs.readFileSync(path.join(ROOT, 'src/blogData.js'), 'utf8');
  const body = src.match(/BLOG_POSTS\s*=\s*\[([\s\S]*)\];/)?.[1];
  if (!body) throw new Error('blog-build: could not find BLOG_POSTS in src/blogData.js');
  const field = (entry, key) => {
    const m = entry.match(new RegExp(`\\b${key}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)")`));
    return m ? (m[1] ?? m[2]).replace(/\\(.)/g, '$1') : undefined;
  };
  const cards = (body.match(/\{[^{}]*\}/g) || []).map((e) => Object.fromEntries(
    ['slug', 'topic', 'title', 'date', 'published', 'modified', 'cover', 'coverAlt'].map((k) => [k, field(e, k)]),
  ));
  for (const c of cards) if (!c.slug || !c.date) throw new Error(`blog-build: blog entry missing slug or date: ${JSON.stringify(c)}`);
  return cards;
}

// Every scheduled post, live or not, newest first.
export async function readScheduledPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.js'));
  const posts = await Promise.all(files.map(async (f) => {
    const post = (await load(path.join(POSTS_DIR, f))).default;
    if (`${post.slug}.js` !== f) throw new Error(`blog-build: ${f} has slug "${post.slug}"`);
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+05:30$/.test(post.publishAt)) throw new Error(`blog-build: ${f} needs publishAt like 2026-12-24T10:00:00+05:30`);
    if (post.date && !(/^\d{4}-\d\d-\d\d$/.test(post.date) && post.date <= post.publishAt.slice(0, 10))) throw new Error(`blog-build: ${f} has a date later than publishAt`);
    return post;
  }));
  return posts.sort((a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt));
}

export const isDue = (post, now = blogNow()) => Date.parse(post.publishAt) <= now;

// Applies the two link rules above to an article body.
export function resolveBody(body, liveSlugs) {
  return body
    .split(/\n{2,}/)
    .map((block) => {
      const m = block.match(/^\{if ([a-z0-9-]+)\}\s*/);
      if (!m) return block;
      return liveSlugs.has(m[1]) ? block.slice(m[0].length) : null;
    })
    .filter((b) => b !== null)
    .join('\n\n')
    .replace(/\[([^\]]+)\]\(\/blogs\/([a-z0-9-]+)\)/g, (all, text, slug) => (liveSlugs.has(slug) ? all : text));
}

// ~200 words a minute, rounded up.
export function countWords(body) {
  return body
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^:::.*$/gm, ' ')
    .replace(/^[\s|:-]+$/gm, ' ')
    .replace(/[#*|]/g, ' ')
    .split(/\s+/).filter((w) => /\w/.test(w)).length;
}

const words = (s) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !['india', 'sports', 'your', 'what', 'with', 'from', 'that'].includes(w)));

// Three live articles: the hand-picked ones first, then the closest matches
// by topic and shared title words. Never the article itself.
export function pickRelated(slug, preferred, cards, count = 3) {
  const self = cards.find((c) => c.slug === slug);
  const live = new Set(cards.map((c) => c.slug));
  const picked = [...new Set(preferred)].filter((s) => s !== slug && live.has(s)).slice(0, count);
  if (picked.length < count && self) {
    const mine = words(`${self.title} ${self.slug}`);
    const rest = cards
      .filter((c) => c.slug !== slug && !picked.includes(c.slug))
      .map((c, i) => ({ slug: c.slug, i, score: (c.topic === self.topic ? 2 : 0) + [...words(`${c.title} ${c.slug}`)].filter((w) => mine.has(w)).length }))
      .sort((a, b) => b.score - a.score || a.i - b.i);
    picked.push(...rest.slice(0, count - picked.length).map((c) => c.slug));
  }
  return picked;
}

export async function buildBlog(now = blogNow()) {
  const [{ ARTICLES }, { ARTICLE_ENDS, HAND_WRITTEN_MINUTES, resolveEnd }, scheduled] = await Promise.all([
    load(path.join(ROOT, 'src/pages/blog/articles.js')),
    load(path.join(ROOT, 'src/pages/blog/articleEnds.js')),
    readScheduledPosts(),
  ]);
  const due = scheduled.filter((p) => isDue(p, now));
  const dueCards = due.map((p) => ({
    slug: p.slug,
    author: 'KORE 360 Editorial Team',
    ...p.card,
    // Optional editorial `date` shown to readers; structured data and the
    // sitemap always use the real go-live time (`published`).
    date: p.date ?? p.publishAt.slice(0, 10),
    published: p.publishAt,
  })).sort((a, b) => b.date.localeCompare(a.date));
  const cards = [...dueCards, ...readBaseCards()];
  const live = new Set(cards.map((c) => c.slug));
  if (live.size !== cards.length) throw new Error('blog-build: two posts share a slug');

  const source = { ...ARTICLES, ...Object.fromEntries(due.map((p) => [p.slug, p.article])) };
  const articles = {};
  const ends = {};
  const minutes = { ...HAND_WRITTEN_MINUTES };
  for (const { slug, topic } of cards) {
    const article = source[slug];
    if (article) {
      const { related, cta, ...rest } = article;
      articles[slug] = { ...rest, body: resolveBody(article.body, live) };
      minutes[slug] = Math.max(1, Math.ceil(countWords(articles[slug].body) / 200));
    }
    const post = due.find((p) => p.slug === slug);
    ends[slug] = {
      ...resolveEnd(slug, topic, post?.end),
      related: pickRelated(slug, (post?.end ?? ARTICLE_ENDS[slug])?.related ?? [], cards),
    };
  }
  return { cards, dueCards, articles, ends, minutes };
}

// The live blog as plain data, in two modules so that pages which only list
// posts don't download every article:
//   virtual:blog-cards     SCHEDULED_CARDS
//   virtual:blog-articles  ARTICLES, ENDS, READING_MINUTES
export function blogPlugin() {
  const MODULES = {
    'virtual:blog-cards': ({ dueCards }) => ({ SCHEDULED_CARDS: dueCards }),
    'virtual:blog-articles': ({ articles, ends, minutes }) => ({ ARTICLES: articles, ENDS: ends, READING_MINUTES: minutes }),
  };
  return {
    name: 'kore-blog',
    resolveId: (id) => (id in MODULES ? `\0${id}` : null),
    async load(id) {
      const pick = id.startsWith('\0') && MODULES[id.slice(1)];
      if (!pick) return null;
      return Object.entries(pick(await buildBlog())).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n');
    },
    handleHotUpdate({ file, server }) {
      if (!file.includes('/src/pages/blog/') || !file.endsWith('.js')) return;
      for (const id of Object.keys(MODULES)) {
        const mod = server.moduleGraph.getModuleById(`\0${id}`);
        if (mod) server.moduleGraph.invalidateModule(mod);
      }
      server.ws.send({ type: 'full-reload' });
    },
  };
}
