import { Link } from 'react-router-dom';
import { openEventEnquiry } from '../GlobalEnquiry.jsx';
import { track } from '../../lib/analytics.js';
import '../../blog.css';

// One leading action per article, routed by topic (revamp brief table).
// kind: 'call' | 'ebook' | 'talent' | 'brief' | 'league' | 'work'
const MAP = {
  'sports-management-colleges-india': { kind: 'call', title: 'Shortlisting colleges?', text: 'Discuss your college shortlist with Krish on a 30-minute Clarity Call: your background, the options you\'re weighing, and what to do first.', label: 'Discuss a college shortlist on a Clarity Call' },
  'sports-management-courses-vs-experience': { kind: 'call', title: 'Course or work first?', text: 'Talk your personal course-or-work decision through 1:1 with someone who has hired for match-day roles.', label: 'Discuss your course/work decision' },
  'careers-in-cricket-beyond-playing': { kind: 'ebook', title: 'See every role behind the match', text: 'Behind the Field maps the nine departments that run a match day, with entry pay and the four ways in. Read it online for ₹99.', label: 'Explore roles in Behind the Field' },
  'how-to-get-job-sports-management-india': { kind: 'ebook', title: 'Start with the map', text: 'Behind the Field covers the departments, entry routes and what your first year looks like. Read it online for ₹99.', label: 'Read the e-book', secondary: { to: '/education/clarity-call#choose-time', label: 'Prefer personal guidance? Book a Clarity Call' } },
  'sports-management-internships-india': { kind: 'talent', title: 'Looking for an internship now?', text: 'See the internships, jobs and recruitment drives KORE 360 Talent currently lists. Applications are free.', label: 'Explore live Talent openings' },
  '5-things-i-wish-i-knew-before-sports-industry': { kind: 'ebook', title: 'The longer version', text: 'Behind the Field is the full map: every department, entry pay and the four ways in. Read it online for ₹99.', label: 'Read Behind the Field' },
  'event-management-pune-mumbai-guide': { kind: 'brief', title: 'Planning an event in Pune or Mumbai?', text: 'Share the city, the type of event and a tentative month. Unknown dates and budgets are fine.', label: 'Discuss a city-specific event brief' },
  'corporate-event-ideas-employees-india': { kind: 'brief', service: 'Corporate Events', title: 'Picked an idea?', text: 'Tell us the team size, city and a rough month, and we\'ll look at the format with you.', label: 'Discuss a corporate event' },
  'corporate-sports-events-india': { kind: 'brief', service: 'Corporate Events', title: 'Planning a corporate sports day?', text: 'Share headcount, sport, city and a tentative month.', label: 'Enquire about a corporate sports day' },
  'how-to-organise-sports-tournament': { kind: 'league', title: 'Running a tournament?', text: 'Share the sport, number of teams, venue city and tentative dates.', label: 'Tell us about your tournament' },
  'corporate-event-management-india': { kind: 'brief', service: 'Corporate Events', title: 'Have a corporate event coming up?', text: 'Send the objective, attendance, city and a rough date. That is enough for a first reply.', label: 'Send a corporate event brief' },
  'event-planning-checklist': { kind: 'brief', title: 'Working through the checklist?', text: 'Tell us what\'s already decided and what isn\'t; we\'ll pick it up from there.', label: 'Discuss plans for an upcoming event' },
  'event-budget-planning-where-the-money-goes': { kind: 'brief', title: 'Building an event budget?', text: 'Share the event, city and the budget range you have in mind, or that it isn\'t set yet.', label: 'Discuss planning and budgeting', secondary: { to: '/events', label: 'See KORE 360 Events' } },
  'what-happens-on-match-day': { kind: 'work', title: 'See match-day operations in practice', text: 'The roles and responsibilities behind real league match days, from venue readiness to logistics.', label: 'See work and match-day operations' },
};

export default function ArticleCta({ slug, title: articleTitle }) {
  const c = MAP[slug];
  if (!c) return null;
  const tr = (item) => track('select_content', { content_type: 'cta', item_id: item, placement: `article:${slug}` });
  let action;
  if (c.kind === 'brief' || c.kind === 'league') {
    action = (
      <button type="button" className="rv-btn rv-btn--primary" aria-haspopup="dialog"
        onClick={() => { tr(c.kind); openEventEnquiry({ service: c.service, league: c.kind === 'league', project: `Found you via the article: ${articleTitle}`, source: `article:${slug}` }); }}>
        {c.label}
      </button>
    );
  } else {
    const to = { call: '/education/clarity-call#choose-time', ebook: '/education/ebook', talent: '/talent#candidates', work: '/work' }[c.kind];
    action = <Link to={to} className="rv-btn rv-btn--primary" onClick={() => tr(c.kind)}>{c.label}</Link>;
  }
  return (
    <aside className="ar-cta" aria-label="Next step">
      <p className="ar-cta-title">{c.title}</p>
      <p className="ar-cta-text">{c.text}</p>
      <div className="rv-actions">
        {action}
        {c.secondary && <Link to={c.secondary.to} className="rv-link" onClick={() => tr('secondary')}>{c.secondary.label}</Link>}
      </div>
      {(c.kind === 'call' || c.kind === 'ebook') && <p className="ar-cta-fine">Educational guidance; it doesn't guarantee admissions, internships, jobs or placement.</p>}
    </aside>
  );
}
