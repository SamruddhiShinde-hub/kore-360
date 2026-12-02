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
  tagline: 'BEYOND EVERY ANGLE.',
  copy: 'Planning, production, people and on-ground execution — every element brought together.',
  cta: { label: 'Explore Our Events', to: '/events' },
};

// Hero media. The 15-second showreel has not been produced yet (no
// approved footage or editing pipeline was available — see the shot list in
// review/homepage-revamp/HERO-SHOT-LIST.md). Until it exists, the hero plays
// a still sequence that follows the same storyboard: five frames × 3 s =
// a 15-second loop. Drop the finished files into public/home/ and set
// `video` to switch over; the stills then stay as the poster/fallback.
export const HERO_MEDIA = {
  video: null, // e.g. { desktop: '/home/showreel-1080.mp4', mobile: '/home/showreel-4x5.mp4', poster: '/home/reel/1-groundwork-1600.webp' }
  frameMs: 3000,
  frames: [
    { id: 'groundwork', desktop: '/home/reel/1-groundwork-1600.webp', mobile: '/home/reel/1-groundwork-m.webp', focal: '50% 45%', source: 'KORE 360 own photo — pitch preparation' },
    { id: 'operations', desktop: '/home/reel/2-operations-1600.webp', mobile: '/home/reel/2-operations-m.webp', focal: '45% 40%', source: 'KORE 360 own photo — on-ground walkthrough' },
    { id: 'production', desktop: '/home/reel/3-production-1600.webp', mobile: '/home/reel/3-production-m.webp', focal: '50% 50%', source: 'Unsplash (illustrative) — floodlit stadium, LED boards' },
    { id: 'people', desktop: '/home/reel/4-people-1600.webp', mobile: '/home/reel/4-people-m.webp', focal: '35% 40%', source: 'KORE 360 own photo — match-day team coordination' },
    { id: 'experience', desktop: '/home/reel/5-experience-1600.webp', mobile: '/home/reel/5-experience-m.webp', focal: '50% 60%', source: 'KORE 360 own photo — LLC Masters stadium, Doha' },
  ],
};

// ---- 02 Experience in numbers ----
// Values supplied by the business owner. Attribution is NOT yet verified
// (company vs founder vs combined team, cumulative or not), so the section
// is titled "Experience behind KORE 360" rather than "KORE 360 projects", the
// crowd figure is labelled "Audience reached" (not "crowds handled") and the
// whole strip stays a draft until `approved` is set after sign-off.
// `count` drives the count-up; `prefix`/`suffix` keep the final formatting.
export const HOME_METRICS = {
  approved: false,
  heading: 'EXPERIENCE BEHIND KORE 360',
  // Discreet attribution line under the strip, e.g. "Cumulative figures across
  // the founder's career, including work before KORE 360." Fill in once the
  // owner confirms what the figures cover; left empty rather than guessed.
  note: '',
  items: [
    { id: 'years', count: 5, prefix: '', suffix: '+', label: 'Years of Experience' },
    { id: 'matches', count: 500, prefix: '', suffix: '+', label: 'Matches Supported' },
    { id: 'budgets', count: 25, prefix: '₹', suffix: ' Cr+', label: 'Event Budgets Handled' },
    { id: 'audience', count: 1, prefix: '', suffix: ' Lakh+', label: 'Audience Reached' },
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
// `image` is an 800×600 crop in public/home/cap/. `imageSource` records
// whether it is KORE 360's own photo or illustrative stock.
const DISCLAIMER = 'Exact responsibilities depend on the final scope agreed for each event.';

export const CAPABILITIES = [
  {
    id: 'strategy-planning', num: '01', name: 'Strategy & Event Planning',
    short: 'Event objectives, scope, budget, timelines, feasibility, planning documents.',
    image: '/home/cap/01-strategy.webp', imageAlt: 'Event leads in discussion at a stadium before a match', imageSource: 'KORE 360 own photo',
    overview: 'Great events begin with thoughtful preparation. KORE 360 brings structure to the early stages of an event by aligning objectives, scope, budgets, timelines and operational requirements.',
    covers: ['Event concept and objectives', 'Event feasibility planning', 'Scope and deliverables mapping', 'Budget planning and cost estimates', 'Master timelines and milestones', 'Project documentation', 'Stakeholder coordination', 'Venue and vendor requirements', 'Operational planning', 'Risk and contingency planning', 'SOPs and execution checklists', 'Pre-event readiness'],
  },
  {
    id: 'league-operations', num: '02', name: 'League & Competition Operations',
    short: 'Fixtures, team operations, officials, auctions, match-day coordination.',
    image: '/home/cap/02-league.webp', imageAlt: 'Players and team staff on the field on match day', imageSource: 'KORE 360 own photo',
    overview: 'From the opening brief to match-day execution, KORE 360 supports the operational planning and coordination required to bring leagues and sporting competitions together.',
    covers: ['Tournament format planning', 'Competition rules and scheduling coordination', 'Fixtures and match schedules', 'Team and player coordination', 'Auction planning and operations', 'Match officials coordination', 'Team managers and operational communication', 'Match-day documentation', 'Venue and dressing room coordination', 'Accreditation', 'Ground operations', 'Match-day manpower', 'Finals and ceremony coordination', 'Operational reporting'],
  },
  {
    id: 'venue-infrastructure', num: '03', name: 'Venue & Infrastructure',
    short: 'Venue sourcing, permissions coordination, layouts, branding, fabrication.',
    image: '/home/cap/03-venue.webp', imageAlt: 'Crew inspecting and marking the pitch during venue preparation', imageSource: 'KORE 360 own photo',
    overview: 'The right environment sets the foundation for the event experience. KORE 360 coordinates venue and infrastructure requirements to help prepare sites for their intended purpose.',
    covers: ['Venue sourcing', 'Site visits and inspections', 'Venue suitability assessments', 'Event layouts', 'Functional zone planning', 'Venue permissions coordination', 'Temporary infrastructure', 'Stage and fabrication coordination', 'Signage and site branding', 'Seating and hospitality layouts', 'Electricity and utility coordination', 'Installation schedules', 'Site readiness checks', 'Dismantling coordination'],
  },
  {
    id: 'production-broadcast', num: '04', name: 'Production & Broadcast',
    short: 'LED, lights, sound, cameras, streaming, technical direction.',
    image: '/home/cap/04-production.webp', imageAlt: 'Camera operator and production crew at a pitch-side presentation', imageSource: 'KORE 360 own photo',
    overview: 'Technical production connects the event plan to the live experience. KORE 360 coordinates production and broadcast elements around the requirements of the event.',
    covers: ['Technical production planning', 'Stage production', 'Audio and sound systems', 'Lighting systems', 'LED displays', 'Camera requirements', 'Broadcast coordination', 'Livestream production support', 'Show graphics and playback', 'Production crew coordination', 'Technical rehearsals', 'Run-of-show planning', 'Show control and communication', 'Production handover'],
  },
  {
    id: 'branding-decor', num: '05', name: 'Event Branding & Décor',
    short: 'Creative identity, stage design, signage, décor, installations.',
    image: '/home/cap/05-branding.webp', imageAlt: 'Award presentation in front of a branded event backdrop', imageSource: 'KORE 360 own photo (C11CL)',
    overview: 'From the first visual impression to the final details, KORE 360 supports event identity and venue presentation through coordinated creative and physical branding elements.',
    covers: ['Creative direction', 'Event visual identity', 'Stage and backdrop design', 'Entrance installations', 'Venue styling', 'Sponsor branding', 'Branded structures', 'Directional signage', 'Photo opportunities', 'Hospitality-zone branding', 'Event décor', 'Fabrication vendor coordination', 'Branding placement and implementation checks'],
  },
  {
    id: 'hospitality-logistics', num: '06', name: 'Hospitality & Logistics',
    short: 'Accommodation, transportation, VIP services, player and team logistics.',
    image: '/home/cap/06-hospitality.webp', imageAlt: 'Team members arriving with luggage beside the team bus', imageSource: 'KORE 360 own photo',
    overview: 'Great event experiences depend on smooth movement and thoughtful coordination. KORE 360 supports travel, accommodation, guest servicing and team logistics across the agreed engagement.',
    covers: ['Travel planning', 'Accommodation coordination', 'Rooming lists', 'Airport transfers', 'Local transportation', 'Team and player movement', 'Guest welcome services', 'VIP hospitality', 'Hospitality desk coordination', 'Catering vendor support', 'Guest itineraries', 'Transport schedules', 'On-ground logistics assistance', 'Issue resolution'],
  },
  {
    id: 'manpower-operations', num: '07', name: 'Manpower & Operations',
    short: 'Project managers, workforce, accreditation, volunteers, vendor coordination.',
    image: '/home/cap/07-manpower.webp', imageAlt: 'Event crew and volunteers gathered on the field', imageSource: 'KORE 360 own photo',
    overview: 'The right team and clear reporting structure make live execution possible. KORE 360 helps organize the people, departments and responsibilities needed for event delivery.',
    covers: ['Event workforce planning', 'Project leads and operations personnel', 'Event coordinators', 'Volunteer management', 'Accreditation personnel', 'Registration teams', 'Venue staff coordination', 'Vendor workforce management', 'Staffing schedules', 'Departmental reporting', 'Event briefings', 'Operational checklists', 'Event-day escalation systems', 'On-ground coordination'],
  },
  {
    id: 'sponsorships-partnerships', num: '08', name: 'Sponsorships & Partnerships',
    short: 'Sponsor sourcing, inventory, pitch decks, commercials, fulfillment.',
    image: '/home/cap/08-sponsorship.webp', imageAlt: 'Match-day coordination in front of sponsor branding boards', imageSource: 'KORE 360 own photo',
    overview: 'Commercial partnerships work best when the opportunity and the proposed deliverables are clearly defined. KORE 360 supports sponsorship planning, outreach and on-ground integration.',
    covers: ['Sponsorship strategy', 'Commercial inventory creation', 'Brand partnership mapping', 'Sponsorship presentations', 'Potential partner identification', 'Sponsorship outreach', 'Commercial discussion support', 'Sponsorship rights and entitlements', 'Brand placement planning', 'Activation coordination', 'Partner servicing', 'Sponsor fulfillment monitoring', 'Post-event partnership reporting'],
    note: 'Sponsorship outcomes depend on the market and the partners involved; securing sponsors is not guaranteed.',
  },
  {
    id: 'marketing-pr', num: '09', name: 'Marketing & PR',
    short: 'Digital campaigns, social content, press, influencers, promotions.',
    image: '/home/cap/09-marketing.webp', imageAlt: 'Interview and content studio set up with lights and camera', imageSource: 'KORE 360 own photo',
    overview: 'The event experience begins before show day. KORE 360 supports communications, content and promotional planning to help build relevant awareness and audience engagement.',
    covers: ['Marketing strategies', 'Promotional planning', 'Digital campaigns', 'Social media content', 'Creative production', 'Influencer/creator coordination', 'Press outreach support', 'Media coordination', 'Event announcements', 'Audience engagement campaigns', 'On-ground content capture', 'Event-day communications', 'Post-event media and highlights'],
  },
  {
    id: 'talent-entertainment', num: '10', name: 'Talent & Entertainment',
    short: 'Anchors, artists, celebrities, ceremonies, performances.',
    image: '/home/cap/10-talent.webp', imageAlt: 'Presenter on stage at a league ceremony', imageSource: 'KORE 360 own photo',
    overview: 'From hosts and artists to live ceremonies, KORE 360 supports talent coordination and entertainment programming that contribute to the overall event experience.',
    covers: ['Hosts and anchors', 'Artists and performers', 'Celebrity appearances', 'Athlete appearance coordination', 'Entertainment programming', 'Opening ceremonies', 'Closing ceremonies', 'Awards presentations', 'Performance schedules', 'Talent logistics', 'Backstage coordination', 'Rehearsals', 'Show flow'],
    note: 'Talent bookings are subject to each artist’s availability and terms; no exclusive relationships are implied.',
  },
  {
    id: 'security-medical-compliance', num: '11', name: 'Security, Medical & Compliance',
    short: 'Specialist vendor coordination, emergency planning, permissions, safety.',
    image: '/home/cap/11-safety.webp', imageAlt: 'Uniformed match-day officials and venue crew lined up on the field', imageSource: 'KORE 360 own photo (illustrative for this service)',
    overview: 'Safe event delivery requires planning and appropriate specialist support. KORE 360 coordinates relevant operational requirements and approved service providers according to the event’s scope.',
    covers: ['Security requirements', 'Specialist security vendor coordination', 'Entry and access planning', 'Accreditation zones', 'Crowd-flow planning support', 'Medical-service requirements', 'Ambulance coordination', 'First-aid arrangements', 'Emergency-response planning support', 'Venue safety coordination', 'Permissions requirements', 'Stakeholder liaison', 'Safety readiness reviews', 'Relevant vendor documentation'],
    note: 'Regulated security, medical and statutory services are delivered by licensed specialist providers; KORE 360 coordinates them.',
  },
  {
    id: 'reporting-handover', num: '12', name: 'Reporting & Handover',
    short: 'Event documentation, sponsor reports, budget reconciliation, review.',
    image: '/home/cap/12-reporting.webp', imageAlt: 'A checklist being completed by hand', imageSource: 'Unsplash (illustrative)',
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
// The requested photo (Krish holding a laptop and a ball, from the
// professional shoot in Google Drive) has not been located in the project
// assets yet. Until it is supplied, the section uses the portrait already
// approved for the About page and stays flagged in the QA report.
export const HOME_FOUNDER = {
  heading: 'THE PERSON BEHIND THE VISION.',
  name: 'KRISH LALWANI',
  role: 'FOUNDER, KORE 360',
  photo: '/about/founder.webp',
  photoW: 1000,
  photoH: 1333,
  photoAlt: 'Krish Lalwani, founder of KORE 360',
  focal: 'center 22%',
  exactPhotoConfirmed: false,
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
      cta: 'Follow KORE 360', image: '/home/hero-mobile.webp', imageAlt: 'KORE 360 event crew together on the field',
    },
    {
      id: 'krish', name: 'KRISH LALWANI', handle: '@krishlalwaniofficial', url: LINKS.krishInstagram,
      desc: 'Sports presenting, industry experiences and moments from behind the scenes.',
      cta: 'Follow Krish', image: '/about/hero-v2-mobile.webp', imageAlt: 'Krish Lalwani presenting at a league ceremony',
    },
  ],
};
