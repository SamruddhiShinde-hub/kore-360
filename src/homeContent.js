// ============================================================
//  KORE 360 — homepage content (events-first homepage)
//  Everything the homepage shows lives here, so copy, approvals
//  and assets can be reviewed in one place. See
//  review/homepage-revamp/QA-REPORT.md for the approval register.
//
//  Publishing rule (same as eventsContent.js): anything with
//  `approved: false` renders only under the Vite dev server
//  (SHOW_DRAFTS) and is left off production builds.
// ============================================================

import { EVENTS_PORTFOLIO } from './eventsContent.js';
import { LINKS, WRITTEN_TESTIMONIALS, TESTIMONIALS } from './data.js';

// ---- 01 Hero — APPROVED COPY. Do not paraphrase. ----
export const HOME_HERO = {
  eyebrow: 'SPORTS · CORPORATE · BRAND EXPERIENCES',
  title: 'FROM THE GROUNDWORK TO THE GRAND EXPERIENCE.',
  titleLines: ['FROM THE GROUNDWORK', 'TO THE GRAND EXPERIENCE.'], // two fixed lines
  tagline: 'BEYOND EVERY ANGLE.',
  copy: 'Planning, production, people and on-ground execution — every element brought together.',
  cta: { label: 'Explore Our Events', to: '/events' },
};

// Hero media: a 15-second edit of licensed Pexels stock footage (Pexels
// License — free commercial use). Ground → preparation → operations →
// production → live experience; the last frame dissolves into the first so
// the loop is seamless. Source clips and licences:
// review/homepage-revamp/HERO-VIDEO-MANIFEST.md. No KORE 360 or personal
// photos are used in the hero. The poster (first frame) is the fallback for
// reduced-motion / data-saver visitors and before the video starts.
export const HERO_MEDIA = {
  desktop: '/home/showreel-v2-1080.mp4',   // 1920×1080, H.264 High@4.0, 25 fps, 15.0 s, no audio
  mobile: '/home/showreel-v2-mobile.mp4',  // 720×1280 (9:16, re-framed per shot), H.264 Main@3.1
  poster: '/home/showreel-v2-poster.webp',
  posterMobile: '/home/showreel-v2-poster-m.webp',
};

// ---- 02 The Scale Wall (experience in numbers) ----
// Figures and labels exactly as supplied by the business owner. Published on
// the owner's instruction (Dec 2026). The supporting records were not
// available to verify here: the heading speaks of "the experience" (not
// "KORE 360 projects") and the budget figure is "managed", never revenue.
// Panel photos are licensed Pexels stock, shown as illustration only.
export const HOME_METRICS = {
  approved: true,
  eyebrow: 'THE SCALE BEHIND THE EXPERIENCE',
  heading: 'NOT JUST EVENTS. EXPERIENCES AT SCALE.',
  items: [
    { id: 'years', count: 5, prefix: '', suffix: '+', label: 'Years of Experience', image: '/home/wall/years-1200.webp', imageMobile: '/home/wall/years-700.webp', focal: '40% 50%', credit: 'Pexels 29775304 — Victor Silva (outdoor event sound & lighting desk)' },
    { id: 'matches', count: 500, prefix: '', suffix: '+', label: 'Matches Supported', feature: true, image: '/home/wall/matches-1600.webp', imageMobile: '/home/wall/matches-700.webp', focal: '50% 55%', credit: 'Pexels 36741130 — Ajay Parab (floodlit cricket stadium at night)' },
    { id: 'budget', count: 25, prefix: '₹', suffix: ' Cr+', label: 'Budget Managed', image: '/home/wall/budget-1200.webp', imageMobile: '/home/wall/budget-700.webp', focal: '50% 50%', credit: 'Pexels 30831640 — Faron Brazis (large-scale stage lighting)' },
    { id: 'crowd', count: 1, prefix: '', suffix: ' Lakh+', label: 'Crowd Handled', image: '/home/wall/crowd-1200.webp', imageMobile: '/home/wall/crowd-700.webp', focal: '50% 40%', credit: 'Pexels 40317556 — Yizi Zeng (packed stadium audience)' },
  ],
};

// ---- 03 Brands we have worked with ----
// Re-uses the authentic logo files from the Events page portfolio
// (public/events/logos — trimmed from each competition's own brand assets).
// Every one of these is a relationship from Krish Lalwani's professional
// career (see FOUNDER_ROLES in workContent.js), not a KORE 360 client
// contract, so the section says so in its sub-line.
export const BRAND_RELATIONSHIP_NOTE = 'Leagues, teams and competitions our founder Krish Lalwani has worked with across his career in sports.';
export const HOME_BRANDS = [
  ...EVENTS_PORTFOLIO.map((p, i) => ({
    id: p.id, name: p.name, logo: p.logo, w: p.w, h: p.h, size: p.size,
    relationship: 'founder', source: 'Events page portfolio (EVENTS_PORTFOLIO)', order: i + 1, approved: true,
  })),
  { id: 'chennai-singams', name: 'Chennai Singams', logo: '/events/logos/chennai-singams.png', w: 106, h: 136, size: [96, 78], relationship: 'founder', source: 'Founder CV (FOUNDER_ROLES); logo already in public/events/logos', order: 10, approved: true },
];

// ---- 04 What we deliver — 12 capabilities (order is fixed) ----
// `image` is an 800×800 crop in public/home/cap/ of a licensed Pexels photo
// (Pexels License: free commercial use, no attribution required). Credits in
// `imageSource`; full list in review/homepage-revamp/QA-REPORT.md.
const DISCLAIMER = 'Exact responsibilities depend on the final scope agreed for each event.';

export const CAPABILITIES = [
  {
    id: 'strategy-planning', num: '01', name: 'Strategy & Event Planning',
    short: 'Event objectives, scope, budget, timelines, feasibility, planning documents.',
    image: '/home/cap/01-strategy-v2.webp', imageAlt: 'Event planning team reviewing a project board together', imageSource: 'Pexels — RDNE Stock project (7581110)',
    overview: 'Great events begin with thoughtful preparation. KORE 360 brings structure to the early stages of an event by aligning objectives, scope, budgets, timelines and operational requirements.',
    covers: ['Event concept and objectives', 'Event feasibility planning', 'Scope and deliverables mapping', 'Budget planning and cost estimates', 'Master timelines and milestones', 'Project documentation', 'Stakeholder coordination', 'Venue and vendor requirements', 'Operational planning', 'Risk and contingency planning', 'SOPs and execution checklists', 'Pre-event readiness'],
  },
  {
    id: 'league-operations', num: '02', name: 'League & Competition Operations',
    short: 'Fixtures, team operations, officials, auctions, match-day coordination.',
    image: '/home/cap/02-league-v2.webp', imageAlt: 'Batter and wicketkeeper during a cricket match', imageSource: 'Pexels — Anil Sharma (30671896)',
    overview: 'From the opening brief to match-day execution, KORE 360 supports the operational planning and coordination required to bring leagues and sporting competitions together.',
    covers: ['Tournament format planning', 'Competition rules and scheduling coordination', 'Fixtures and match schedules', 'Team and player coordination', 'Auction planning and operations', 'Match officials coordination', 'Team managers and operational communication', 'Match-day documentation', 'Venue and dressing room coordination', 'Accreditation', 'Ground operations', 'Match-day manpower', 'Finals and ceremony coordination', 'Operational reporting'],
  },
  {
    id: 'venue-infrastructure', num: '03', name: 'Venue & Infrastructure',
    short: 'Venue sourcing, permissions coordination, layouts, branding, fabrication.',
    image: '/home/cap/03-venue-v2.webp', imageAlt: 'Outdoor stage truss and sound rig being set up at sunset', imageSource: 'Pexels — Andre Moura (2897776)',
    overview: 'The right environment sets the foundation for the event experience. KORE 360 coordinates venue and infrastructure requirements to help prepare sites for their intended purpose.',
    covers: ['Venue sourcing', 'Site visits and inspections', 'Venue suitability assessments', 'Event layouts', 'Functional zone planning', 'Venue permissions coordination', 'Temporary infrastructure', 'Stage and fabrication coordination', 'Signage and site branding', 'Seating and hospitality layouts', 'Electricity and utility coordination', 'Installation schedules', 'Site readiness checks', 'Dismantling coordination'],
  },
  {
    id: 'production-broadcast', num: '04', name: 'Production & Broadcast',
    short: 'LED, lights, sound, cameras, streaming, technical direction.',
    image: '/home/cap/04-production-v2.webp', imageAlt: 'Camera operator with headset running a broadcast camera', imageSource: 'Pexels — Caleb Oquendo (34516462)',
    overview: 'Technical production connects the event plan to the live experience. KORE 360 coordinates production and broadcast elements around the requirements of the event.',
    covers: ['Technical production planning', 'Stage production', 'Audio and sound systems', 'Lighting systems', 'LED displays', 'Camera requirements', 'Broadcast coordination', 'Livestream production support', 'Show graphics and playback', 'Production crew coordination', 'Technical rehearsals', 'Run-of-show planning', 'Show control and communication', 'Production handover'],
  },
  {
    id: 'branding-decor', num: '05', name: 'Event Branding & Décor',
    short: 'Creative identity, stage design, signage, décor, installations.',
    image: '/home/cap/05-branding-v2.webp', imageAlt: 'Event stage dressed with lighting and floral décor', imageSource: 'Pexels — Luis Morales Torres (37975405)',
    overview: 'From the first visual impression to the final details, KORE 360 supports event identity and venue presentation through coordinated creative and physical branding elements.',
    covers: ['Creative direction', 'Event visual identity', 'Stage and backdrop design', 'Entrance installations', 'Venue styling', 'Sponsor branding', 'Branded structures', 'Directional signage', 'Photo opportunities', 'Hospitality-zone branding', 'Event décor', 'Fabrication vendor coordination', 'Branding placement and implementation checks'],
  },
  {
    id: 'hospitality-logistics', num: '06', name: 'Hospitality & Logistics',
    short: 'Accommodation, transportation, VIP services, player and team logistics.',
    image: '/home/cap/06-hospitality-v2.webp', imageAlt: 'Transfer bus waiting at an airport terminal', imageSource: 'Pexels — Radubradu (15511266)',
    overview: 'Great event experiences depend on smooth movement and thoughtful coordination. KORE 360 supports travel, accommodation, guest servicing and team logistics across the agreed engagement.',
    covers: ['Travel planning', 'Accommodation coordination', 'Rooming lists', 'Airport transfers', 'Local transportation', 'Team and player movement', 'Guest welcome services', 'VIP hospitality', 'Hospitality desk coordination', 'Catering vendor support', 'Guest itineraries', 'Transport schedules', 'On-ground logistics assistance', 'Issue resolution'],
  },
  {
    id: 'manpower-operations', num: '07', name: 'Manpower & Operations',
    short: 'Project managers, workforce, accreditation, volunteers, vendor coordination.',
    image: '/home/cap/07-manpower-v2.webp', imageAlt: 'Volunteer accreditation badge on an event lanyard', imageSource: 'Pexels — cottonbro studio (6565756)',
    overview: 'The right team and clear reporting structure make live execution possible. KORE 360 helps organize the people, departments and responsibilities needed for event delivery.',
    covers: ['Event workforce planning', 'Project leads and operations personnel', 'Event coordinators', 'Volunteer management', 'Accreditation personnel', 'Registration teams', 'Venue staff coordination', 'Vendor workforce management', 'Staffing schedules', 'Departmental reporting', 'Event briefings', 'Operational checklists', 'Event-day escalation systems', 'On-ground coordination'],
  },
  {
    id: 'sponsorships-partnerships', num: '08', name: 'Sponsorships & Partnerships',
    short: 'Sponsor sourcing, inventory, pitch decks, commercials, fulfillment.',
    image: '/home/cap/08-sponsorship-v2.webp', imageAlt: 'Business partners shaking hands on a deal', imageSource: 'Pexels — Ketut Subiyanto (4963357)',
    overview: 'Commercial partnerships work best when the opportunity and the proposed deliverables are clearly defined. KORE 360 supports sponsorship planning, outreach and on-ground integration.',
    covers: ['Sponsorship strategy', 'Commercial inventory creation', 'Brand partnership mapping', 'Sponsorship presentations', 'Potential partner identification', 'Sponsorship outreach', 'Commercial discussion support', 'Sponsorship rights and entitlements', 'Brand placement planning', 'Activation coordination', 'Partner servicing', 'Sponsor fulfillment monitoring', 'Post-event partnership reporting'],
    note: 'Sponsorship outcomes depend on the market and the partners involved; securing sponsors is not guaranteed.',
  },
  {
    id: 'marketing-pr', num: '09', name: 'Marketing & PR',
    short: 'Digital campaigns, social content, press, influencers, promotions.',
    image: '/home/cap/09-marketing-v2.webp', imageAlt: 'Camera on a tripod recording interview content', imageSource: 'Pexels — Anna Shvets (6593773)',
    overview: 'The event experience begins before show day. KORE 360 supports communications, content and promotional planning to help build relevant awareness and audience engagement.',
    covers: ['Marketing strategies', 'Promotional planning', 'Digital campaigns', 'Social media content', 'Creative production', 'Influencer/creator coordination', 'Press outreach support', 'Media coordination', 'Event announcements', 'Audience engagement campaigns', 'On-ground content capture', 'Event-day communications', 'Post-event media and highlights'],
  },
  {
    id: 'talent-entertainment', num: '10', name: 'Talent & Entertainment',
    short: 'Anchors, artists, celebrities, ceremonies, performances.',
    image: '/home/cap/10-talent-v2.webp', imageAlt: 'Live performer on a lit stage', imageSource: 'Pexels — Nandhu Kumar (1613240)',
    overview: 'From hosts and artists to live ceremonies, KORE 360 supports talent coordination and entertainment programming that contribute to the overall event experience.',
    covers: ['Hosts and anchors', 'Artists and performers', 'Celebrity appearances', 'Athlete appearance coordination', 'Entertainment programming', 'Opening ceremonies', 'Closing ceremonies', 'Awards presentations', 'Performance schedules', 'Talent logistics', 'Backstage coordination', 'Rehearsals', 'Show flow'],
    note: 'Talent bookings are subject to each artist’s availability and terms; no exclusive relationships are implied.',
  },
  {
    id: 'security-medical-compliance', num: '11', name: 'Security, Medical & Compliance',
    short: 'Specialist vendor coordination, emergency planning, permissions, safety.',
    image: '/home/cap/11-safety-v2.webp', imageAlt: 'Event security staff member seen from behind', imageSource: 'Pexels — Patrick (38228688)',
    overview: 'Safe event delivery requires planning and appropriate specialist support. KORE 360 coordinates relevant operational requirements and approved service providers according to the event’s scope.',
    covers: ['Security requirements', 'Specialist security vendor coordination', 'Entry and access planning', 'Accreditation zones', 'Crowd-flow planning support', 'Medical-service requirements', 'Ambulance coordination', 'First-aid arrangements', 'Emergency-response planning support', 'Venue safety coordination', 'Permissions requirements', 'Stakeholder liaison', 'Safety readiness reviews', 'Relevant vendor documentation'],
    note: 'Regulated security, medical and statutory services are delivered by licensed specialist providers; KORE 360 coordinates them.',
  },
  {
    id: 'reporting-handover', num: '12', name: 'Reporting & Handover',
    short: 'Event documentation, sponsor reports, budget reconciliation, review.',
    image: '/home/cap/12-reporting-v2.webp', imageAlt: 'Charts and a notebook beside a laptop during a project review', imageSource: 'Pexels — Lukas Blazek (669610)',
    overview: 'The work continues after the event concludes. KORE 360 supports structured reporting, documentation, reconciliation and the handover of agreed deliverables.',
    covers: ['Event completion documentation', 'Operational reports', 'Project summaries', 'Sponsor deliverable reports', 'Vendor handover', 'Expenditure tracking', 'Budget reconciliation support', 'Media handover coordination', 'Stakeholder feedback', 'Project review meetings', 'Lessons learned', 'Future-event recommendations'],
  },
].map((c) => ({ ...c, disclaimer: DISCLAIMER }));

export const capabilityById = (id) => CAPABILITIES.find((c) => c.id === id);

// ---- Event brief form (simplified enquiry) ----
// Must match BRIEF_OPTIONS.eventType in api/submit-league-enquiry.js.
export const BRIEF_EVENT_TYPES = [
  'Sports League / Tournament',
  'Corporate Event',
  'Brand Activation',
  'Entertainment / Live Event',
  'Production or Other Event Support',
];

// ---- 05 Founder ----
// The requested photo: Krish holding a laptop with a ball in mid-air, in the
// KORE 360 crest sweater from the same shoot as the Drive "krish photoshoot"
// folder. That folder (250 frames, DSC00001–250) has no laptop frame; this
// image is the site's existing asset src/assets/sports-marketing.jpg
// (1800×1404). Square crop only (x 330–1734), no retouching. The original
// full-resolution file still needs locating — see the QA report.
export const HOME_FOUNDER = {
  heading: 'THE PERSON BEHIND THE VISION.',
  name: 'KRISH LALWANI',
  role: 'FOUNDER, KORE 360',
  photo: '/about/founder-laptop-ball.webp',
  photoW: 1200,
  photoH: 1200,
  photoAlt: 'Krish Lalwani, founder of KORE 360, holding a laptop with a cricket ball in the air',
  focal: 'center center',
  exactPhotoConfirmed: true,
  bio: [
    'Krish Lalwani founded KORE 360 with an understanding of what it takes to bring live sporting experiences together — both in front of the audience and behind the scenes.',
    'His professional journey spans sports presenting, league logistics, team coordination and on-ground event operations, shaping an execution-led approach to planning, people and delivery.',
    'Through KORE 360, he brings that perspective into a business focused on connecting the right expertise, partners and operational systems around every event brief.',
  ],
};

// ---- 06 Testimonials ----
// Only genuine, already-published testimonials. The ones available today
// come from KORE 360 Education's 1:1 Clarity Call (data.js), so each card
// says so — no event-client testimonials exist in the project yet.
const CLARITY_CONTEXT = 'Clarity Call · KORE 360 Education';
export const HOME_TESTIMONIALS = {
  heading: 'WORDS FROM THE PEOPLE WE WORK WITH.',
  videos: TESTIMONIALS.map((t, i) => ({
    id: `video-${i + 1}`, poster: t.poster, video: t.video, caption: t.caption, context: CLARITY_CONTEXT,
  })),
  written: WRITTEN_TESTIMONIALS.map((t, i) => ({ id: `written-${i + 1}`, ...t, context: CLARITY_CONTEXT })),
};

// ---- 07 Instagram ----
export const HOME_SOCIAL = {
  heading: 'THE STORY DOESN’T END AT SHOWTIME.',
  copy: 'Go behind the brief, the build and the big moments. Follow KORE 360 for the work we create, and Krish for a closer look at life behind the events.',
  profiles: [
    {
      id: 'kore360', name: 'KORE 360', handle: '@kore360.in', url: LINKS.instagram,
      desc: 'Event builds, operations, team moments and the experiences we bring together.',
      cta: 'Follow KORE 360', image: '/home/social-kore-v2.webp', focal: '50% 38%', showLogo: true,
      imageAlt: 'KORE 360 crew marking the pitch on match day',
      imageSource: 'KORE 360 own photo (ECL match-day pitch preparation)',
    },
    {
      id: 'krish', name: 'KRISH LALWANI', handle: '@krishlalwaniofficial', url: LINKS.krishInstagram,
      desc: 'Sports presenting, industry experiences and moments from behind the scenes.',
      cta: 'Follow Krish', image: '/home/social-krish-v2.webp', focal: '55% 16%',
      imageAlt: 'Krish Lalwani in cricket whites with bat and gloves, professional portrait',
      imageSource: 'Krish Lalwani professional photoshoot, DSC00205 (Drive folder "krish photoshoot"); same shoot as his Instagram profile picture',
    },
  ],
};
