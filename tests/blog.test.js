import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildBlog, readScheduledPosts, resolveBody } from '../blog-build.js';
import { missingPosts } from '../publish-due-posts.js';
import { readBlogPosts } from '../generate-sitemap.js';
import { ARTICLE_ENDS, CTA_TYPES, defaultCtaType } from '../src/pages/blog/articleEnds.js';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const at = (iso) => Date.parse(iso);
const scheduled = await readScheduledPosts();
const END = at('2027-01-01T00:00:00+05:30');
// Just before and exactly at every publish time, plus the end state.
const MOMENTS = [...scheduled.flatMap((p) => [at(p.publishAt) - 1000, at(p.publishAt)]), END];

const app = read('src/App.jsx');
const routes = new Set([...app.matchAll(/path="([^":*]+)" element=\{<(?!Navigate)/g)].map((m) => m[1]));
const HAND = Object.fromEntries([...app.matchAll(/path="\/blogs\/([a-z0-9-]+)" element=\{<(\w+) /g)].map((m) => [m[1], read(`src/pages/blog/${m[2]}.jsx`)]));
const ids = new Set(['pages/Events', 'pages/Talent', 'components/PackageFolders', 'components/EventServices'].flatMap((p) => [...read(`src/${p}.jsx`).matchAll(/\bid="([\w-]+)"/g)].map((m) => m[1])));
const linksIn = (body) => [...body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1]);

test('a scheduled post is public from its publish time and not before', async () => {
  for (const p of scheduled) {
    const before = await buildBlog(at(p.publishAt) - 1000);
    const after = await buildBlog(at(p.publishAt));
    assert.ok(!before.cards.some((c) => c.slug === p.slug) && !before.articles[p.slug], `${p.slug} early`);
    assert.ok(after.cards.some((c) => c.slug === p.slug) && after.articles[p.slug], `${p.slug} missing`);
    assert.ok(!(await readBlogPosts(at(p.publishAt) - 1000)).some((c) => c.slug === p.slug));
    assert.ok((await readBlogPosts(at(p.publishAt))).some((c) => c.slug === p.slug));
  }
});

test('at every step, nothing public names an unpublished post', async () => {
  for (const now of MOMENTS) {
    const blog = await buildBlog(now);
    const out = JSON.stringify([blog.dueCards, blog.articles, blog.ends, blog.minutes]);
    for (const p of scheduled) if (at(p.publishAt) > now) assert.ok(!out.includes(p.slug), `${p.slug} leaked`);
    assert.ok(!out.includes('{if '));
  }
});

test('every internal link goes to a real page', async () => {
  const blog = await buildBlog(END);
  const live = new Set(blog.cards.map((c) => c.slug));
  const all = Object.entries(blog.articles).flatMap(([s, a]) => linksIn(a.body).map((l) => [s, l]));
  for (const [s, src] of Object.entries(HAND)) for (const m of src.matchAll(/<BlogLink to="([^"]+)"/g)) all.push([s, m[1]]);
  for (const [from, link] of all) {
    const [path, hash] = link.split('#');
    const slug = path.match(/^\/blogs\/(.+)$/)?.[1];
    assert.ok(slug ? live.has(slug) : routes.has(path), `${from} → ${link}`);
    assert.notEqual(slug, from, `${from} links to itself`);
    if (hash) assert.ok(ids.has(hash), `${from} → missing #${hash}`);
  }
});

test('every article has five or more body links and two or more inbound', async () => {
  const blog = await buildBlog(END);
  const inbound = {};
  for (const { slug } of blog.cards) {
    const links = HAND[slug] ? [...HAND[slug].matchAll(/<BlogLink to="([^"]+)"/g)].map((m) => m[1]) : linksIn(blog.articles[slug].body);
    assert.ok(new Set(links).size >= 5, `${slug} has ${new Set(links).size} links`);
    for (const l of new Set(links)) (inbound[l] ??= new Set()).add(slug);
  }
  const lonely = blog.cards.map((c) => c.slug).filter((s) => (inbound[`/blogs/${s}`]?.size ?? 0) < 2);
  assert.deepEqual(lonely, []);
});

test('three related articles and one valid call to action, always', async () => {
  for (const now of MOMENTS) {
    const { cards, ends, minutes } = await buildBlog(now);
    const live = new Set(cards.map((c) => c.slug));
    for (const { slug } of cards) {
      const { related, ctaType, heading, text } = ends[slug];
      assert.equal(new Set(related).size, 3);
      assert.ok(related.every((r) => r !== slug && live.has(r)));
      assert.ok(CTA_TYPES[ctaType] && routes.has(CTA_TYPES[ctaType].to) && heading && text);
      assert.doesNotMatch(`${heading} ${text}`, /₹|\bfree\b|guarantee/i);
      assert.ok(minutes[slug] > 0);
    }
  }
  assert.equal(defaultCtaType('some-new-post'), defaultCtaType('some-new-post'));
});

test('assigned calls to action', async () => {
  const { ends } = await buildBlog(END);
  const want = {
    'sports-management-career-india': 'clarity-call', 'how-to-get-job-in-cricket-leagues': 'ebook',
    'careers-in-cricket-industry': 'clarity-call', 'career-opportunities-after-sports-management': 'ebook',
    'sports-management-internship-interview': 'ebook', 'sports-management-salary-india': 'clarity-call',
    'sports-event-manager-responsibilities': 'clarity-call', 'sports-management-resume-for-freshers': 'ebook',
    'how-to-organise-cricket-league-india': 'clarity-call', 'how-cricket-player-auctions-work': 'ebook',
    'how-to-get-cricket-tournament-sponsors': 'ebook', 'cricket-tournament-cost-india': 'clarity-call',
    'sports-event-management-company-india': 'clarity-call', 'corporate-sports-day-planning-checklist': 'ebook',
    'sports-brand-activations-india': 'clarity-call',
  };
  for (const [slug, type] of Object.entries(want)) assert.equal(ends[slug].ctaType, type, slug);
  assert.ok(Object.keys(ARTICLE_ENDS).every((s) => ends[s]));
});

test('scheduled posts have complete, unique metadata and a cover', async () => {
  const { articles, cards } = await buildBlog(END);
  for (const key of ['seoTitle', 'title', 'description']) {
    const values = Object.values(articles).map((a) => a[key]);
    assert.equal(new Set(values).size, values.length, `duplicate ${key}`);
  }
  for (const p of scheduled) {
    const { seoTitle, title, description, keywords, body } = p.article;
    assert.ok(seoTitle.length >= 45 && seoTitle.length <= 60, `${p.slug} seoTitle ${seoTitle.length}`);
    assert.ok(description.length >= 140 && description.length <= 160, `${p.slug} description ${description.length}`);
    assert.ok(title === p.card.title && keywords && p.card.coverAlt && p.card.excerpt);
    assert.ok(fs.existsSync(new URL(`../public${p.card.cover}`, import.meta.url)), `${p.slug} cover`);
    assert.doesNotMatch(body, /^# /m);
    assert.doesNotMatch(body, /\[(click here|read more|learn more)\]/i);
    const faqs = body.split('## Frequently asked questions')[1].match(/^### /gm).length;
    assert.ok(faqs >= 4 && faqs <= 6);
  }
  const days = cards.map((c) => c.date);
  assert.deepEqual(days.slice(0, scheduled.length), [...days.slice(0, scheduled.length)].sort().reverse());
});

test('budget tables add up', () => {
  const num = (x) => Number(x.replace(/\D/g, ''));
  const { body } = scheduled.find((p) => p.slug === 'cricket-tournament-cost-india').article;
  for (const section of body.split('## Scenario ').slice(1)) {
    const rows = [...section.split('\n## ')[0].matchAll(/^\| .+? \| ([\d,]+) \| (₹[\d,]+) \| (₹[\d,]+) \|$/gm)];
    for (const [line, q, u, t] of rows) assert.equal(num(q) * num(u), num(t), line);
    const sub = rows.reduce((n, r) => n + num(r[3]), 0);
    assert.equal(num(section.match(/\*\*Subtotal:\*\* (₹[\d,]+)/)[1]), sub);
    assert.equal(num(section.match(/\*\*Total:\*\* (₹[\d,]+)/)[1]), Math.round(sub * 1.1));
  }
});

test('links to unpublished posts become text', () => {
  const src = 'See [the guide](/blogs/later).\n\n{if later} More in [it](/blogs/later).\n\nEnd.';
  assert.equal(resolveBody(src, new Set()), 'See the guide.\n\nEnd.');
  assert.equal(resolveBody(src, new Set(['later'])), 'See [the guide](/blogs/later).\n\nMore in [it](/blogs/later).\n\nEnd.');
});

test('the publisher acts only on posts that are due and not live', () => {
  const posts = [{ slug: 'a', publishAt: '2026-12-25T10:00:00+05:30' }, { slug: 'b', publishAt: '2026-12-26T10:00:00+05:30' }];
  const xml = '<urlset><loc>https://www.kore360.in/blogs/a</loc></urlset>';
  assert.deepEqual(missingPosts(posts, '<urlset/>', at('2026-12-25T09:59:00+05:30')), []);
  assert.deepEqual(missingPosts(posts, '<urlset/>', at('2026-12-25T10:01:00+05:30')), ['a']);
  assert.deepEqual(missingPosts(posts, xml, at('2026-12-25T10:01:00+05:30')), []);
  assert.deepEqual(missingPosts(posts, xml, at('2026-12-27T10:01:00+05:30')), ['b']);
});
