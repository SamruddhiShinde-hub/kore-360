// ============================================================
//  How every article ends: one call to action, then three related
//  articles. Rendered by components/blog/ArticleEnd.jsx.
//
//  ctaType: 'clarity-call' | 'ebook'. Scheduled posts carry the same
//  fields in their own file (`end`). An article with no ctaType gets one
//  from its slug, so it never changes between visits, devices or builds.
//  `related` is in order of preference; blog-build.js keeps the first
//  three that are live and tops up by topic if needed.
//
//  E-book copy must stick to what Behind the Field covers: the nine
//  departments, which one fits which background, what the first year is
//  like, how pay and titles progress, and four ways in. No prices here
//  (see api/_lib/pricing.js) and never call it free.
// ============================================================

export const CTA_TYPES = {
  'clarity-call': { to: '/education/clarity-call', event: 'blog_clarity_call_click', label: 'Book a 1:1 Clarity Call' },
  ebook: { to: '/education/ebook', event: 'blog_ebook_click', label: 'Get the E-book' },
};

// Used only when an article has no copy of its own.
const FALLBACK = {
  careers: {
    'clarity-call': { heading: 'Still figuring out where you fit in the sports industry?', text: 'Discuss your background, interests and options with Krish Lalwani, and leave with a clearer plan for your next step.' },
    ebook: { heading: 'Ready to take your first step into sports?', text: 'Behind the Field explains the nine departments behind a match, which one suits your background, and four realistic ways in.' },
  },
  events: {
    'clarity-call': { heading: 'Want to build a career running events like these?', text: 'Talk through sports operations and event roles with Krish Lalwani in a personal conversation about your background and next step.' },
    ebook: { heading: 'Curious about what happens behind the scenes?', text: 'If you want to work on events like these, Behind the Field shows what each match-day department does and how people get their start.' },
  },
};

// Same slug, same answer, everywhere (FNV-1a; no randomness).
export function defaultCtaType(slug) {
  let h = 0x811c9dc5;
  for (const ch of slug) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h % 2 ? 'ebook' : 'clarity-call';
}

export function resolveEnd(slug, topic, own) {
  const end = own ?? ARTICLE_ENDS[slug] ?? {};
  const ctaType = end.ctaType ?? defaultCtaType(slug);
  if (!CTA_TYPES[ctaType]) throw new Error(`articleEnds: unknown ctaType "${ctaType}" for ${slug}`);
  const { heading, text } = end.heading ? end : FALLBACK[topic === 'events' ? 'events' : 'careers'][ctaType];
  return { ctaType, heading, text, label: end.label ?? CTA_TYPES[ctaType].label };
}

// Reading times for the four posts that have their own page component
// (everything else is counted from its text at build time).
export const HAND_WRITTEN_MINUTES = {
  'what-happens-on-match-day': 4,
  'event-budget-planning-where-the-money-goes': 7,
  '5-things-i-wish-i-knew-before-sports-industry': 6,
  'sports-management-internships-india': 9,
};

export const ARTICLE_ENDS = {
  // ---- December 2026: sports careers ----
  'sports-management-career-india': {
    ctaType: 'clarity-call',
    heading: 'Still figuring out where you fit in the sports industry?',
    text: 'Discuss your background, interests and career options with Krish Lalwani and build a clearer plan for your next step.',
    related: ['sports-management-salary-india', 'career-opportunities-after-sports-management', 'how-to-get-job-in-cricket-leagues', 'careers-in-cricket-industry'],
  },
  'how-to-get-job-in-cricket-leagues': {
    ctaType: 'ebook',
    heading: 'Know the departments before you apply.',
    text: 'Behind the Field walks through the nine departments that run a cricket match, what each handles on match day, and four ways people get their first role.',
    related: ['careers-in-cricket-industry', 'how-cricket-player-auctions-work', 'what-happens-on-match-day', 'sports-management-career-india'],
  },
  'careers-in-cricket-industry': {
    ctaType: 'clarity-call',
    heading: 'Twelve roles. Which one is yours?',
    text: 'Talk through your strengths and background with Krish Lalwani, and narrow a long list of cricket careers down to the one or two worth pursuing first.',
    related: ['how-to-get-job-in-cricket-leagues', 'how-cricket-player-auctions-work', 'careers-in-cricket-beyond-playing', 'what-happens-on-match-day'],
  },
  'career-opportunities-after-sports-management': {
    ctaType: 'ebook',
    heading: 'Put your degree to work.',
    text: 'You know the theory. Behind the Field adds the view from the ground: what each department does, what the first year feels like and how titles and pay move.',
    related: ['sports-management-salary-india', 'sports-management-resume-for-freshers', 'sports-management-career-india', 'sports-management-colleges-india'],
  },

  // ---- October 2026 ----
  'sports-management-colleges-india': {
    ctaType: 'clarity-call',
    heading: 'Choosing a course is easier once you know the job.',
    text: 'Before you commit to a programme, speak to Krish Lalwani about the roles you are aiming for and what to look for in a course that leads there.',
    related: ['career-opportunities-after-sports-management', 'sports-management-courses-vs-experience', 'sports-management-salary-india', 'sports-management-career-india'],
  },
  'sports-management-courses-vs-experience': {
    ctaType: 'ebook',
    heading: 'See what the work looks like first.',
    text: 'Behind the Field shows what each sports department does day to day and how people from different backgrounds enter, so you can plan study and experience together.',
    related: ['sports-management-colleges-india', 'career-opportunities-after-sports-management', 'sports-management-internships-india'],
  },
  'event-management-pune-mumbai-guide': {
    ctaType: 'clarity-call',
    heading: 'Would you rather be on the team running the event?',
    text: 'If you are exploring a career in sports events, a personal conversation with Krish Lalwani can help you find a sensible first role and a plan to reach it.',
    related: ['sports-event-management-company-india', 'corporate-event-management-india', 'event-planning-checklist', 'event-budget-planning-where-the-money-goes'],
  },
  'careers-in-cricket-beyond-playing': {
    ctaType: 'ebook',
    heading: 'Find the department that suits you.',
    text: 'Commerce, media, tech or a former player? Behind the Field maps common backgrounds to the match-day departments where they fit best.',
    related: ['careers-in-cricket-industry', 'how-to-get-job-in-cricket-leagues', 'what-happens-on-match-day'],
  },
  'corporate-event-ideas-employees-india': {
    ctaType: 'ebook',
    heading: 'Enjoy planning days like these?',
    text: 'Organising people, venues and timings is a career in sport too. Behind the Field explains the departments that do it professionally and how to get in.',
    related: ['corporate-sports-day-planning-checklist', 'corporate-sports-events-india', 'corporate-event-management-india', 'event-planning-checklist'],
  },
  'corporate-sports-events-india': {
    ctaType: 'clarity-call',
    heading: 'Thinking of making sports events your job?',
    text: 'HR and operations experience carries over to sport more often than people expect. Discuss how yours might with Krish Lalwani, one to one.',
    related: ['corporate-sports-day-planning-checklist', 'corporate-event-ideas-employees-india', 'how-to-organise-sports-tournament'],
  },
  'how-to-get-job-sports-management-india': {
    ctaType: 'clarity-call',
    heading: 'Turn a broad search into a short list.',
    text: 'Share your background with Krish Lalwani and work out which roles to target, what is missing from your profile and what to do over the next 90 days.',
    related: ['sports-management-resume-for-freshers', 'sports-management-internship-interview', 'sports-management-internships-india', 'sports-management-career-india'],
  },
  'how-to-organise-sports-tournament': {
    ctaType: 'ebook',
    heading: 'Curious about what happens behind the scenes?',
    text: 'If running tournaments appeals to you as a career, Behind the Field breaks down the departments behind a match, from venue operations to logistics.',
    related: ['how-to-organise-cricket-league-india', 'cricket-tournament-cost-india', 'what-happens-on-match-day', 'event-planning-checklist', 'corporate-sports-events-india'],
  },
  'corporate-event-management-india': {
    ctaType: 'clarity-call',
    heading: 'Considering a move from corporate events into sport?',
    text: 'Vendor, budget and show-day skills travel well. Talk to Krish Lalwani about where they fit in sports operations and how to make the switch.',
    related: ['event-management-pune-mumbai-guide', 'event-planning-checklist', 'corporate-sports-events-india'],
  },
  'event-planning-checklist': {
    ctaType: 'ebook',
    heading: 'If checklists are your thing, sport needs you.',
    text: 'Venue operations and logistics run on them. Behind the Field explains what those departments handle on match day and how beginners get started.',
    related: ['event-budget-planning-where-the-money-goes', 'corporate-sports-day-planning-checklist', 'how-to-organise-sports-tournament', 'corporate-event-management-india'],
  },

  // ---- August 2026 ----
  'sports-management-internships-india': {
    ctaType: 'ebook',
    heading: 'Take your preparation one step further.',
    text: 'Behind the Field covers the departments you could intern in, what the first year honestly looks like, and four routes in to work on at the same time.',
    related: ['sports-management-internship-interview', 'sports-management-resume-for-freshers', 'how-to-get-job-sports-management-india', 'sports-management-career-india'],
  },
  '5-things-i-wish-i-knew-before-sports-industry': {
    ctaType: 'clarity-call',
    heading: 'Ask the questions you wish someone would answer.',
    text: 'Thirty minutes with Krish Lalwani on your situation: where you are now, where you could start, and what to do in the next 90 days.',
    related: ['sports-management-internships-india', 'what-happens-on-match-day', 'sports-management-career-india'],
  },
  'event-budget-planning-where-the-money-goes': {
    ctaType: 'ebook',
    heading: 'Good with numbers and calm under pressure?',
    text: 'There is room for you in sport. Behind the Field shows where finance and operations skills fit among the departments that run a league.',
    related: ['cricket-tournament-cost-india', 'event-planning-checklist', 'how-to-organise-sports-tournament', 'event-management-pune-mumbai-guide'],
  },
  'what-happens-on-match-day': {
    ctaType: 'clarity-call',
    heading: 'Want to build a career behind the game?',
    text: 'Understand the opportunities in cricket operations, league management and sports events through a personal conversation with Krish Lalwani.',
    related: ['sports-event-manager-responsibilities', 'how-to-organise-sports-tournament', 'careers-in-cricket-industry', 'how-to-get-job-in-cricket-leagues'],
  },
};
