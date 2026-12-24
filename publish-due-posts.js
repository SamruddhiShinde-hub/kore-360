// Run by .github/workflows/publish-scheduled-posts.yml. Works out whether a
// scheduled blog post is due but not yet on the live site, and prints
// `publish=true|false` for the workflow, which then pushes a commit so Vercel
// rebuilds. Comparing against the live sitemap (not a stored list) means a
// late, repeated or failed run simply tries again at the next tick.

import fs from 'node:fs';
import { isDue, readScheduledPosts } from './blog-build.js';

const SITEMAP = 'https://www.kore360.in/sitemap.xml';

export function missingPosts(posts, liveXml, now) {
  return posts.filter((p) => isDue(p, now) && !liveXml.includes(`/blogs/${p.slug}</loc>`)).map((p) => p.slug);
}

async function main() {
  const res = await fetch(`${SITEMAP}?t=${Date.now()}`, { headers: { 'Cache-Control': 'no-cache' } });
  if (!res.ok) throw new Error(`publish-due-posts: live sitemap returned ${res.status}`);
  const xml = await res.text();
  if (!xml.includes('<urlset')) throw new Error('publish-due-posts: live sitemap is not XML');
  const missing = missingPosts(await readScheduledPosts(), xml, Date.now());
  console.log(missing.length ? `Due but not live: ${missing.join(', ')}` : 'Nothing due.');
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `publish=${missing.length > 0}\nslugs=${missing.join(', ')}\n`);
  }
}

if (process.argv[1]?.endsWith('publish-due-posts.js')) await main();
