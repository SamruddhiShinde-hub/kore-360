import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { XMAS_CODE, XMAS_STARTS_AT, XMAS_DOORS_END, XMAS_ENDS_AT as OFFER_END, isXmasLive, getClarityPricing } from '../data.js';
import { track } from '../lib/analytics.js';
import { formatOfferEnd } from '../lib/quote.js';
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

const fmtLastDay = (iso) => formatOfferEnd(iso);

// Small Santa's sleigh + two reindeer, drawn as lightweight vector art.
function Sleigh() {
  return (
    <svg className="xm-sleigh" viewBox="0 0 220 60" width="220" height="60" aria-hidden="true" focusable="false">
      <g fill="#F3EDE3">
        {/* reindeer 1 */}
        <path d="M18 34c6-2 12-2 18 0l4-6 2 1-3 6 3 3-2 6h-3l1-5-4-2c-5 2-11 2-16 0l-3 6h-3l3-7-5-2 1-3 7 3z" />
        <path d="M37 27l3-8m-1 3l5-3m-6 1l-3-5" stroke="#F3EDE3" strokeWidth="1.6" fill="none" />
        {/* reindeer 2 */}
        <path d="M58 32c6-2 12-2 18 0l4-6 2 1-3 6 3 3-2 6h-3l1-5-4-2c-5 2-11 2-16 0l-3 6h-3l3-7-5-2 1-3 7 3z" />
        <path d="M77 25l3-8m-1 3l5-3m-6 1l-3-5" stroke="#F3EDE3" strokeWidth="1.6" fill="none" />
        {/* reins */}
        <path d="M40 33 C 80 30, 110 34, 140 36" stroke="#F3EDE3" strokeWidth="1" fill="none" opacity="0.7" />
        {/* sleigh + Santa */}
        <path d="M128 30h52c6 0 10 4 10 9v3h-60l-6-8z" />
        <path d="M122 46h70c4 0 6-2 7-5l2 1c-1 5-4 7-9 7h-70z" />
        <circle cx="158" cy="22" r="6" />
        <path d="M151 30c1-6 5-9 7-9s7 3 8 9z" />
        <path d="M156 16l8-6 3 2-7 5z" />
      </g>
    </svg>
  );
}

let sleighShownThisSession = false;

// ---- Advent calendar: six columns desktop, four phone ----
export function AdventCalendar() {
  const now = useNow(60000);
  const today = adventDay(now);
  const live = isXmasLive(now);
  const [open, setOpen] = useState(() => new Set());
  const [flyKey, setFlyKey] = useState(0);
  const [tip, setTip] = useState(null);
  const gridRef = useRef(null);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onDoor = (n) => {
    if (n > today) return;
    setOpen((o) => new Set(o).add(n));
    setTip(n);
    track('xmas_door_open', { door: n });
    if (!sleighShownThisSession && !reduced) { sleighShownThisSession = true; setFlyKey((k) => k + 1); }
  };

  const onKeyDown = (e) => {
    const cols = window.matchMedia('(max-width: 767px)').matches ? 4 : 6;
    const keys = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
    if (!(e.key in keys)) return;
    const btns = [...gridRef.current.querySelectorAll('button')];
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    btns[Math.max(0, Math.min(btns.length - 1, i + keys[e.key]))].focus();
  };

  // Door clock, kept separate from the offer clock.
  let clock;
  if (today === 0) clock = <>The first door opens on <strong>1 December</strong>.{live && ' The Clarity Call offer is already live.'}</>;
  else if (today <= 24) clock = <>Door {today} is open today.{today < 24 ? ` Door ${today + 1} opens tomorrow.` : ' This is the last door.'}</>;
  else clock = <>The calendar has ended; every tip stays readable.{live && <> The Clarity Call offer still runs until {fmtLastDay(OFFER_END)}.</>}</>;

  const shown = tip ? ADVENT_DOORS[tip - 1] : null;

  return (
    <section className="xm-cal" id="calendar" aria-labelledby="xm-cal-title">
      <div className="xm-cal-inner">
        <div className="xm-cal-head">
          <h2 id="xm-cal-title" className="xm-cal-title">24 days of sports-career tips</h2>
          <p className="xm-cal-clock">{clock}</p>
        </div>

        <div className="xm-board">
          {flyKey > 0 && <span key={flyKey} className="xm-fly" aria-hidden="true"><Sleigh /></span>}
          <ol ref={gridRef} className="xm-grid" onKeyDown={onKeyDown} aria-label="Advent doors, 1 to 24 December">
            {ADVENT_DOORS.map((d, i) => {
              const n = i + 1;
              const locked = n > today;
              const isToday = n === today;
              const isOpen = open.has(n);
              return (
                <li key={n}>
                  <button
                    type="button"
                    className={`xm-door${isToday ? ' is-today' : ''}${locked ? ' is-locked' : ''}${isOpen ? ' is-open' : ''}`}
                    onClick={() => onDoor(n)}
                    aria-disabled={locked || undefined}
                    aria-controls={locked ? undefined : 'xm-tip'}
                    aria-label={locked ? `Door ${n}, unlocks ${n} December` : `Door ${n}, ${n} December${isToday ? ', today' : ''}: ${isOpen ? d.title : 'open this door'}`}
                  >
                    <span className="xm-door-back" aria-hidden="true">{isOpen ? d.title : ''}</span>
                    <span className="xm-door-flap" aria-hidden="true">
                      <span className="xm-door-num">{n}</span>
                      <span className="xm-door-tag">{locked ? <><span className="xm-tag-word">Unlocks </span>{n} Dec</> : isToday ? 'Today' : `${n} Dec`}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div id="xm-tip" className={`xm-tip${shown ? ' is-shown' : ''}`} aria-live="polite">
          {shown ? (
            <>
              <span className="xm-tip-day">Door {tip} · {tip} December</span>
              <h3 className="xm-tip-title">{shown.title}</h3>
              <p className="xm-tip-body">{shown.body}</p>
            </>
          ) : today === 0 ? (
            <>
              <span className="xm-tip-day">Preview of door 1</span>
              <h3 className="xm-tip-title">{ADVENT_DOORS[0].title}</h3>
              <p className="xm-tip-body">{ADVENT_DOORS[0].body}</p>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}

// ---- Campaign hero: split layout, live HTML offer copy ----
export function XmasHero() {
  const live = useXmasLive();
  const p = getClarityPricing();
  return (
    <section className="xm-hero" aria-labelledby="xm-hero-title">
      <div className="xm-hero-inner">
        <div className="xm-hero-copy">
          <p className="xm-eyebrow">{live ? 'Christmas at KORE 360' : '1:1 Clarity Call'}</p>
          <h1 id="xm-hero-title" className="xm-title">Which role in sport is right for you?</h1>
          <p className="xm-sub">Spend 30 minutes with Krish exploring where your background fits.</p>
          {live ? (
            <div className="xm-offer">
              <p className="xm-price"><span className="xm-price-now">{p.withCodePrice} with {p.campaignCode}</span></p>
              <p className="xm-offer-clock">Regular price {p.price}. Enter the code at checkout. Offer ends {fmtLastDay(p.offerEndsAt)}.</p>
            </div>
          ) : (
            <div className="xm-offer">
              <p className="xm-price"><span className="xm-price-now">{p.price}</span></p>
              <p className="xm-offer-clock">30 minutes on Google Meet.</p>
            </div>
          )}
          <div className="xm-ctas">
            <Link to="/education/clarity-call#choose-time" className="hx-btn hx-btn--primary xm-primary"
              onClick={() => track('select_content', { content_type: 'cta', item_id: 'clarity_call', placement: 'xmas_hero' })}>
              Choose a time
            </Link>
            {live && <CopyCode source="xmas_hero" />}
          </div>
        </div>
        <picture className="xm-hero-art">
          <source media="(max-width: 767px)" srcSet="/revamp/mobile/christmas-career-call.webp" width="800" height="1000" />
          <img src="/revamp/desktop/christmas-career-call.webp" width="1122" height="748" alt="A student on a video call at home beside a decorated Christmas tree." fetchpriority="high" decoding="async" />
        </picture>
      </div>
    </section>
  );
}

// ---- One contextual seasonal card (Home, Education) ----
export function XmasSeasonalCard({ placement = 'card' }) {
  const live = useXmasLive();
  if (!live) return null;
  const p = getClarityPricing();
  return (
    <aside className="xm-card" aria-labelledby={`xm-card-${placement}`}>
      <picture className="xm-card-art">
        <source media="(max-width: 767px)" srcSet="/revamp/mobile/christmas-career-call.webp" width="800" height="1000" />
        <img src="/revamp/desktop/christmas-career-call.webp" width="1122" height="748" alt="" loading="lazy" decoding="async" />
      </picture>
      <div className="xm-card-body">
        <p className="xm-eyebrow">Christmas at KORE 360</p>
        <h3 id={`xm-card-${placement}`} className="xm-card-title">A 1:1 career call for {p.withCodePrice} with {p.campaignCode}</h3>
        <p className="xm-card-text">Regular price {p.price}. Enter the code at checkout, until {fmtLastDay(p.offerEndsAt)}. Plus 24 days of sports-career tips.</p>
        <div className="xm-ctas">
          <Link to="/christmas" className="hx-btn hx-btn--primary xm-primary" onClick={() => track('select_content', { content_type: 'cta', item_id: 'christmas', placement })}>See the Christmas offer</Link>
        </div>
      </div>
    </aside>
  );
}

export { XMAS_CODE };
