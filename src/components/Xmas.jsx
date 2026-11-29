import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { XMAS_CODE, XMAS_STARTS_AT, XMAS_DOORS_END, isXmasLive } from '../data.js';
import { track } from '../lib/analytics.js';
import { useQuote, formatINR, formatOfferEnd } from '../lib/quote.js';
import '../xmas.css';

// ============================================================
//  Christmas at KORE 360 — the backstage-pass campaign.
//
//  Two clocks, kept apart in copy and code:
//   • the offer (XMAS500, flat 50% off the Clarity Call) — pricing.js,
//     live now through 31 Dec IST; every price here comes from useQuote.
//   • the doors (24 career tips) — 1 to 24 Dec IST; tips stay readable
//     afterwards. Neither clock is announced to screen readers as it ticks.
//  After the offer ends, discount claims disappear everywhere and /christmas
//  keeps working as a regular-price route to the Clarity Call.
// ============================================================

export const ADVENT_DOORS = [
  { title: 'Pick one lane', body: 'Events, marketing, athlete management, ops. Pick the one that excites you most and go deep before going wide.' },
  { title: 'Fix your LinkedIn headline', body: 'Say what you want to do in sport, not just what you study. Recruiters search by role, not degree.' },
  { title: 'Volunteer at one match', body: 'One day on the ground teaches more about match-day ops than a month of reading about it.' },
  { title: 'Send one cold message', body: 'Short, specific, polite. Ask one question someone can answer in two lines.' },
  { title: 'Learn the money side', body: 'Sponsorship, ticketing, media rights. Know how a league actually earns before you pitch to one.' },
  { title: 'Make a one-page CV', body: 'One page, results first. Cut anything that doesn\'t help you get a sports role.' },
  { title: 'Follow up, kindly', body: 'No reply in a week? One polite follow-up is normal. Two is the limit.' },
  { title: 'Read the trades daily', body: 'Ten minutes a day on sports business news gives you something real to talk about in interviews.' },
  { title: 'Know your "why sport"', body: 'Every interviewer asks it. Have a 30-second answer that isn\'t "I love cricket".' },
  { title: 'Build a tiny portfolio', body: 'A mock sponsorship deck or an event run-sheet shows more than a certificate does.' },
  { title: 'Map the companies', body: 'List 20 leagues, agencies and event firms you\'d work for. Now you have a target list.' },
  { title: 'Practise out loud', body: 'Record yourself answering three interview questions. Watch it once. Fix one thing.' },
  { title: 'Match-day is a timeline', body: 'Everything runs on a run-sheet. Learn to think in minutes, not hours.' },
  { title: 'Ask better questions', body: '"What does a normal week look like?" beats "Any openings?" every single time.' },
  { title: 'Internships compound', body: 'Your first role won\'t be your dream role. It\'s the ladder to it.' },
  { title: 'Learn one tool well', body: 'Excel, Canva or a CRM. Being the person who\'s fast at one tool gets you kept on.' },
  { title: 'Look beyond cricket', body: 'Football, kabaddi, esports, marathons. Some of the fastest-growing roles are outside cricket.' },
  { title: 'Say yes to grunt work', body: 'Carrying boxes at 6am is how people learn who to trust with bigger jobs.' },
  { title: 'Write down what you learn', body: 'After every event or call, note three things. That notebook becomes your interview stories.' },
  { title: 'Stay in touch', body: 'A short "hope the league went well" message keeps doors open months later.' },
  { title: 'Get a second opinion', body: 'Talk your plan through with someone already in the industry before you commit a year to it.' },
  { title: 'Ask someone who hires', body: 'Thirty minutes with someone who has hired for sports roles can save months of guessing.' },
  { title: 'Set 3 goals for 2027', body: 'One skill, one connection, one application a week. Small, specific, trackable.' },
  { title: 'Keep these tips', body: 'That\'s all 24. None of them expire with the season: come back to them whenever you need a nudge.' },
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
// 0 before 1 Dec; 1–24 during; 25 once door 24 has passed (all readable).
function adventDay(now) {
  if (now < Date.parse(XMAS_STARTS_AT)) return 0;
  if (now >= Date.parse(XMAS_DOORS_END)) return 25;
  return new Date(now + IST_OFFSET_MS).getUTCDate();
}

function useNow(ms) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function useXmasLive() {
  return isXmasLive(useNow(60000));
}

export function CopyCode({ source }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(XMAS_CODE); } catch { /* code is visible anyway */ }
    setCopied(true);
    track('xmas_code_copied', { source });
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" onClick={copy} className="xm-code" aria-label={`Copy offer code ${XMAS_CODE}`}>
      <span className="xm-code-text">{XMAS_CODE}</span>
      <span className="xm-code-action" aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

// Pages where the seasonal bar would repeat what's already on screen or
// interrupt a purchase/enquiry.
const RIBBON_QUIET = [/^\/christmas/, /^\/education\/(clarity-call|ebook|live-webinar)/, /^\/booking-confirmed/, /^\/events/, /^\/contact/];

export function XmasRibbon() {
  const live = useXmasLive();
  const { pathname } = useLocation();
  if (!live || RIBBON_QUIET.some((re) => re.test(pathname))) return null;
  return (
    <Link to="/christmas" className="xm-ribbon" onClick={() => track('select_content', { content_type: 'cta', item_id: 'xmas_ribbon', placement: 'ribbon' })}>
      <span>Christmas at KORE 360: <b>flat 50% off</b> a 1:1 Clarity Call until 31 Dec</span>
      <span className="xm-ribbon-link" aria-hidden="true">See the offer →</span>
    </Link>
  );
}

// "₹999 · normally ₹1,999 · flat 50% off" + the offer's own clock.
function OfferPrice({ withEnd = true }) {
  const { quote, verified } = useQuote('clarity');
  if (!quote.discountPaise) {
    return <p className="xm-price"><span className="xm-price-now">{formatINR(quote.totalPaise)}</span></p>;
  }
  return (
    <div>
      <p className="xm-price">
        <span className="xm-price-now">{formatINR(quote.totalPaise)}</span>
        <span className="xm-price-was">normally {formatINR(quote.regularPaise)}</span>
        <span className="xm-price-off">Flat {quote.percentOff}% off</span>
      </p>
      {withEnd && (
        <p className="xm-offer-clock">
          The offer is live today and ends {formatOfferEnd(quote.offerEndsAt)}. {verified ? `${quote.appliedCode} is applied automatically.` : ''}
        </p>
      )}
    </div>
  );
}

function PrimaryCta({ placement }) {
  const { quote } = useQuote('clarity');
  return (
    <Link to="/education/clarity-call#choose-time" className="hx-btn hx-btn--primary xm-primary"
      onClick={() => track('select_content', { content_type: 'cta', item_id: 'clarity_call', placement })}>
      Choose a time · {formatINR(quote.totalPaise)}
    </Link>
  );
}

// ---- The calendar: its own heading, its own clock ----
export function AdventCalendar() {
  const now = useNow(60000);
  const today = adventDay(now);
  const [open, setOpen] = useState(null); // door number whose tip is showing
  const gridRef = useRef(null);

  const onDoor = (n) => {
    if (n > today) return;
    setOpen((o) => (o === n ? null : n));
    track('xmas_door_open', { door: n });
  };

  // Arrow keys move between doors (grid order); Tab still works normally.
  const onKeyDown = (e) => {
    const cols = window.matchMedia('(max-width: 600px)').matches ? 4 : window.matchMedia('(max-width: 900px)').matches ? 6 : 8;
    const keys = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
    if (!(e.key in keys)) return;
    const btns = [...gridRef.current.querySelectorAll('button')];
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    btns[Math.max(0, Math.min(btns.length - 1, i + keys[e.key]))].focus();
  };

  const clockText = today === 0
    ? 'The first door opens on 1 December.'
    : today <= 24
      ? `Door ${today} is open today.${today < 24 ? ` Door ${today + 1} opens tomorrow.` : ''}`
      : 'All 24 doors are open. Every tip stays readable.';

  const shown = open ? ADVENT_DOORS[open - 1] : null;

  return (
    <section className="xm-cal" id="calendar" aria-labelledby="xm-cal-title">
      <div className="xm-cal-inner">
        <div className="xm-cal-head">
          <h2 id="xm-cal-title" className="xm-cal-title">24 days of sports-career tips</h2>
          <p className="xm-cal-clock">{clockText}</p>
        </div>

        {today === 0 && (
          <div className="xm-preview">
            <span className="xm-preview-tag">Preview · door 1</span>
            <p className="xm-preview-title">{ADVENT_DOORS[0].title}</p>
            <p className="xm-preview-body">{ADVENT_DOORS[0].body}</p>
          </div>
        )}

        <ol ref={gridRef} className="xm-grid" onKeyDown={onKeyDown} aria-label="Advent doors, 1 to 24 December">
          {ADVENT_DOORS.map((d, i) => {
            const n = i + 1;
            const locked = n > today;
            const isToday = n === today;
            const isOpen = open === n;
            const label = locked ? `${n} Dec` : isToday ? 'Today' : 'Tip';
            return (
              <li key={n}>
                <button
                  type="button"
                  className={`xm-door${isToday ? ' is-today' : ''}${locked ? ' is-locked' : ''}${isOpen ? ' is-open' : ''}`}
                  onClick={() => onDoor(n)}
                  aria-disabled={locked || undefined}
                  aria-expanded={locked ? undefined : isOpen}
                  aria-controls={locked ? undefined : 'xm-tip'}
                  aria-label={locked ? `Door ${n}, opens ${n} December` : `Door ${n}${isToday ? ', today' : ''}: ${d.title}`}
                >
                  <span className="xm-door-flap" aria-hidden="true">
                    <span className="xm-door-num">{n}</span>
                    <span className="xm-door-tag">{label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div id="xm-tip" className={`xm-tip${shown ? ' is-shown' : ''}`} aria-live="polite">
          {shown && (
            <>
              <span className="xm-tip-day">Door {open} · {open} December</span>
              <h3 className="xm-tip-title">{shown.title}</h3>
              <p className="xm-tip-body">{shown.body}</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// ---- Full campaign hero (/christmas) ----
export function XmasHero() {
  const live = useXmasLive();
  return (
    <section className="xm-hero" aria-labelledby="xm-hero-title">
      <picture className="xm-hero-art">
        <source media="(max-width: 760px)" srcSet="/christmas/pass-crop-480.webp 480w, /christmas/pass-crop-800.webp 800w" sizes="100vw" width="800" height="461" />
        <img src="/christmas/pass-1536.webp" srcSet="/christmas/pass-960.webp 960w, /christmas/pass-1536.webp 1536w" sizes="100vw" alt="" width="1536" height="1024" fetchpriority="high" decoding="async" />
      </picture>
      <div className="xm-hero-inner">
        <div className="xm-hero-copy">
          <p className="xm-eyebrow">Christmas at KORE 360</p>
          <h1 id="xm-hero-title" className="xm-title">Find your way into sport this Christmas.</h1>
          <p className="xm-sub">Spend 30 minutes with Krish talking through the roles that fit your background and where to start.</p>
          {!live && <p className="xm-offer-clock">The Christmas offer has ended. The Clarity Call is still open at its regular price.</p>}
          <OfferPrice />
          <div className="xm-ctas">
            <PrimaryCta placement="xmas_hero" />
            <a href="#calendar" className="xm-textlink">Open the career calendar</a>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---- Compact, price-aware card (Education) ----
export function XmasCompact() {
  const live = useXmasLive();
  if (!live) return null;
  return (
    <aside className="xm-compact" aria-labelledby="xm-compact-title">
      <img className="xm-compact-art" src="/christmas/pass-crop-480.webp" alt="" width="480" height="277" loading="lazy" decoding="async" />
      <div className="xm-compact-body">
        <p className="xm-eyebrow">Christmas at KORE 360</p>
        <h3 id="xm-compact-title" className="xm-compact-title">1:1 Clarity Call, flat 50% off</h3>
        <OfferPrice />
        <div className="xm-ctas">
          <PrimaryCta placement="education_xmas_card" />
          <Link to="/christmas#calendar" className="xm-textlink">Open the career calendar</Link>
        </div>
      </div>
    </aside>
  );
}

export { XMAS_CODE };
