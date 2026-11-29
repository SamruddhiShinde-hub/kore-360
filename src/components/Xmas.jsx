import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { XMAS_CODE, XMAS_STARTS_AT, XMAS_ENDS_AT, isXmasLive } from '../data.js';
import { track } from '../lib/analytics.js';
import { useQuote, formatINR } from '../lib/quote.js';
import '../xmas.css';

// ============================================================
//  KORE 360 Christmas advent campaign: XMAS500 = flat 50% off the
//  Clarity Call. Everything here hides itself after XMAS_ENDS_AT.
// ============================================================

// 24 doors, 1 to 24 Dec. Each is a short sports-career tip. Keep them
// advice, not new offers: the only discount this campaign promises is XMAS500.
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
  { title: 'Gift yourself clarity', body: 'A 30-minute 1:1 with Krish can save months of guessing. XMAS500 makes it ₹999.' },
  { title: 'Set 3 goals for 2027', body: 'One skill, one connection, one application a week. Small, specific, trackable.' },
  { title: 'Christmas Eve', body: 'Last door! XMAS500 stays live till 31 Dec. Book your Clarity Call and start 2027 with a plan.' },
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
// Day-of-month in IST during Dec 2026, else 0 (before) / 25 (after).
function adventDay(now = Date.now()) {
  if (now < Date.parse(XMAS_STARTS_AT)) return 0;
  const ist = new Date(now + IST_OFFSET_MS);
  if (ist.getUTCFullYear() === 2026 && ist.getUTCMonth() === 11) return ist.getUTCDate();
  return 25;
}

function useNow(intervalMs) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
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
    <button type="button" onClick={copy} className="xm-code" aria-label={`Copy coupon code ${XMAS_CODE}`}>
      <span className="xm-code-text">{XMAS_CODE}</span>
      <span className="xm-code-action" aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

// Slim, static announcement bar at the top of the nav.
export function XmasRibbon() {
  const live = useXmasLive();
  if (!live) return null;
  return (
    <Link to="/christmas" className="xm-ribbon" onClick={() => track('xmas_ribbon_click')}>
      <span>Christmas offer: <b>flat 50% off</b> a 1:1 Clarity Call, now ₹999 · code <b className="xm-ribbon-code">{XMAS_CODE}</b></span>
      <span className="xm-ribbon-link" aria-hidden="true">Advent calendar →</span>
    </Link>
  );
}

export function AdventCalendar() {
  const now = useNow(60000);
  const today = adventDay(now);
  const [opened, setOpened] = useState(() => {
    try { return JSON.parse(localStorage.getItem('kore_advent_opened') || '[]'); } catch { return []; }
  });
  const [active, setActive] = useState(null);
  const [note, setNote] = useState('');

  const persist = useCallback((next) => {
    setOpened(next);
    try { localStorage.setItem('kore_advent_opened', JSON.stringify(next)); } catch { /* private mode */ }
  }, []);

  const onDoor = (n) => {
    if (n > today) {
      setNote(`Day ${n} opens on ${n} December.`);
      return;
    }
    if (!opened.includes(n)) persist([...opened, n]);
    setNote('');
    setActive(n);
    track('xmas_door_open', { door: n });
  };

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setActive(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  const door = active ? ADVENT_DOORS[active - 1] : null;

  return (
    <div className="xm-cal">
      <ol className="xm-grid" aria-label="Advent calendar, 24 days">
        {ADVENT_DOORS.map((d, i) => {
          const n = i + 1;
          const locked = n > today;
          const isToday = n === today;
          const seen = opened.includes(n) && !locked;
          return (
            <li key={n}>
              <button
                type="button"
                className={`xm-day${isToday ? ' is-today' : ''}${locked ? ' is-locked' : ''}${seen ? ' is-seen' : ''}`}
                onClick={() => onDoor(n)}
                aria-label={locked ? `Day ${n}, opens ${n} December` : `Open day ${n}: ${d.title}`}
              >
                <span className="xm-day-num">{n}</span>
                {isToday && <span className="xm-day-tag">Today</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="xm-cal-note" role="status" aria-live="polite">
        {note || (today === 0 ? 'Day 1 opens on 1 December. The code works today.' : 'A new tip unlocks every day until 24 December.')}
      </p>

      {door && createPortal(
        <div className="xm-dialog-back" onClick={() => setActive(null)}>
          <div className="xm-dialog" role="dialog" aria-modal="true" aria-labelledby="xm-dialog-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="xm-dialog-x" aria-label="Close" onClick={() => setActive(null)}>×</button>
            <div className="xm-eyebrow">Day {active} · {active} December</div>
            <h3 id="xm-dialog-title" className="xm-dialog-title">{door.title}</h3>
            <p className="xm-dialog-body">{door.body}</p>
            <div className="xm-dialog-offer">
              <span>Flat 50% off a Clarity Call (₹1,999 → ₹999), till 31 Dec</span>
              <CopyCode source={`door_${active}`} />
            </div>
            <Link to="/education/clarity-call" className="hx-btn hx-btn--primary xm-dialog-cta" onClick={() => track('xmas_door_cta', { door: active })}>Book a Clarity Call →</Link>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

// Promo section used on Home, Education and /christmas.
export function XmasPromo({ source, headingId = 'xm-promo-title', as: Heading = 'h2' }) {
  const live = useXmasLive();
  if (!live) return null;
  return (
    <section className="xm-promo" aria-labelledby={headingId}>
      <div className="xm-promo-inner">
        <div className="xm-promo-copy">
          <div className="xm-eyebrow">Advent calendar · 1–24 December</div>
          <Heading id={headingId} className="xm-title">Flat 50% off a Clarity Call this Christmas</Heading>
          <p className="xm-lede">One sports-career tip a day, for 24 days. And through 31 December, {XMAS_CODE} takes a flat 50% off a 1:1 Clarity Call with Krish. It's applied automatically when you book.</p>
          <XmasPrice />
          <div className="xm-actions">
            <Link to="/education/clarity-call#choose-time" className="hx-btn hx-btn--primary" onClick={() => track('xmas_promo_cta', { source })}>Choose a time →</Link>
          </div>
          <p className="xm-copyline">Your code, applied automatically at booking: <CopyCode source={source} /></p>
        </div>
        <AdventCalendar />
      </div>
    </section>
  );
}

function XmasPrice() {
  const { quote } = useQuote('clarity');
  if (!quote.discountPaise) return null;
  return (
    <div className="xm-price">
      <span className="xm-price-now">{formatINR(quote.totalPaise)}</span>
      <span className="xm-price-was">{formatINR(quote.regularPaise)}</span>
      <span className="xm-price-off">Flat {quote.percentOff}% off</span>
    </div>
  );
}

// One-line note for the Clarity Call page and the checkout form.
export function XmasStrip({ onApply }) {
  const live = useXmasLive();
  if (!live) return null;
  return (
    <div className="xm-strip">
      <span>Christmas offer: flat 50% off with <b>{XMAS_CODE}</b> (₹1,999 → ₹999).</span>
      {onApply ? (
        <button type="button" className="xm-strip-btn" onClick={onApply}>Apply</button>
      ) : (
        <CopyCode source="clarity_strip" />
      )}
    </div>
  );
}

export { XMAS_CODE, XMAS_ENDS_AT };
