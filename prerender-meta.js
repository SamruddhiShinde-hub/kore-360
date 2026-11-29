// Writes per-route copies of dist/index.html with route-specific share
// metadata (title, description, image, canonical), so links shared on
// WhatsApp/LinkedIn — whose crawlers don't run JavaScript — preview the
// right page. Vercel serves dist/<route>/index.html before the SPA rewrite.
// Runs as part of `postbuild`. React still sets the same tags at runtime.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, 'dist');
const SITE = 'https://kore360.in';

const ROUTES = [
  { path: '/events', title: 'Events: sports leagues, corporate events and brand experiences · KORE 360', description: 'KORE 360 plans and runs sports leagues, corporate events and brand experiences: format and budget, venue and match-day operations, production, sponsor delivery and workforce.', image: '/og/events.jpg' },
  { path: '/work', title: 'Our Work · KORE 360', description: 'What KORE 360 and its founder Krish Lalwani actually handled: league operations, logistics and match-day delivery, labelled by role.', image: '/og/work-llc.jpg' },
  { path: '/work/legends-league-cricket', title: "Legends League Cricket: Krish Lalwani's role · KORE 360", description: 'Four Legends League Cricket editions, 2022–2026: from hospitality to venue and cricket operations, logistics and catering, and central logistics.', image: '/og/work-llc.jpg' },
  { path: '/work/entertainers-cricket-league', title: "Entertainers Cricket League: Krish Lalwani's role · KORE 360", description: 'Cricket operations for two Entertainers Cricket League seasons in Delhi (Aug–Sep 2024 and Feb–Mar 2025).', image: '/og/work-ecl.jpg' },
  { path: '/work/c11cl', title: "C11CL: Krish Lalwani's role · KORE 360", description: 'Strategic Director of the Champions 11 Cricket League (C11CL), October 2026.', image: '/og/work-c11cl.jpg' },
  { path: '/about', title: 'About KORE 360 | Sports & Event Management | Krish Lalwani', description: 'KORE 360 plans and runs sports leagues, corporate events and brand experiences. Founded by Krish Lalwani after years in league venue, cricket operations and logistics roles.', image: '/og/about.jpg' },
  { path: '/education', title: 'Education: Clarity Calls and the Behind the Field e-book · KORE 360', description: 'Where do you want to start in sport? A 30-minute 1:1 Clarity Call with Krish Lalwani, or the ₹99 Behind the Field e-book.', image: '/og/education.jpg' },
  { path: '/education/clarity-call', title: 'Clarity Call with Krish Lalwani · KORE 360', description: 'Find your next step in sports management: 30 minutes on Google Meet with Krish Lalwani.', image: '/og/education.jpg' },
  { path: '/education/ebook', title: 'Behind the Field — E-book · KORE 360', description: 'Read Behind the Field by Krish Lalwani online for ₹99: the nine departments, entry pay and the four ways into sports management.', image: '/og/ebook.jpg' },
  { path: '/christmas', title: 'Christmas at KORE 360: ₹999 Clarity Call with XMAS500', description: 'Which role in sport is right for you? 30 minutes with Krish Lalwani. ₹999 with code XMAS500 (regular ₹1,999), entered at checkout until 31 December.', image: '/og/christmas.jpg' },
  { path: '/talent', title: 'Sports Jobs, Internships and Placements · KORE 360', description: 'Internships, jobs and live recruitment drives in sport, plus athlete and artist bookings for events.' },
  { path: '/blogs', title: 'Blog · KORE 360', description: 'Ground-level stories on how sport is actually run: match days, events and careers.' },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function render(html, r) {
  const url = `${SITE}${r.path}`;
  const t = esc(r.title);
  const d = esc(r.description);
  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${d}$2`);
  if (r.image) {
    const img = `${SITE}${r.image}`;
    out = out
      .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${img}$2`)
      .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${img}$2`);
  }
  return out;
}

const base = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
for (const r of ROUTES) {
  const dir = path.join(DIST, r.path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(base, r));
}
console.log(`prerender-meta: wrote share metadata for ${ROUTES.length} routes`);
