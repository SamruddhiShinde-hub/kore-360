import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { XMAS_CODE, XMAS_STARTS_AT, XMAS_ENDS_AT, isXmasLive } from '../data.js';
import { track } from '../lib/analytics.js';
import { usePrefersReducedMotion } from '../lib/motion.js';
import '../xmas.css';

// ============================================================
//  KORE 360 Christmas advent campaign — XMAS500 (₹500 off the
//  Clarity Call). Everything here hides itself after XMAS_ENDS_AT.
// ============================================================

// 24 doors, Dec 1–24. Each one is a short, practical sports-career nudge
// plus the code. Keep them advice, not new offers — the only discount this
// campaign promises is XMAS500.
export const ADVENT_DOORS = [
  { icon: '🎯', title: 'Pick one lane', body: 'Events, marketing, athlete management, ops. Pick the one that excites you most and go deep before going wide.' },
  { icon: '📇', title: 'Fix your LinkedIn headline', body: 'Say what you want to do in sport, not just what you study. Recruiters search by role, not degree.' },
  { icon: '🏟️', title: 'Volunteer at one match', body: 'One day on the ground teaches more about match-day ops than a month of reading about it.' },
  { icon: '✉️', title: 'Send one cold message', body: 'Short, specific, polite. Ask one question someone can answer in two lines.' },
  { icon: '📚', title: 'Learn the money side', body: 'Sponsorship, ticketing, media rights. Know how a league actually earns before you pitch to one.' },
  { icon: '🧾', title: 'Make a one-page CV', body: 'One page, results first. Cut anything that doesn\'t help you get a sports role.' },
  { icon: '🤝', title: 'Follow up, kindly', body: 'No reply in a week? One polite follow-up is normal. Two is the limit.' },
  { icon: '📰', title: 'Read the trades daily', body: 'Ten minutes a day on sports business news gives you something real to talk about in interviews.' },
  { icon: '🧠', title: 'Know your "why sport"', body: 'Every interviewer asks it. Have a 30-second answer that isn\'t "I love cricket".' },
  { icon: '🗂️', title: 'Build a tiny portfolio', body: 'A mock sponsorship deck or an event run-sheet shows more than a certificate does.' },
  { icon: '📍', title: 'Map the companies', body: 'List 20 leagues, agencies and event firms you\'d work for. Now you have a target list.' },
  { icon: '🎤', title: 'Practise out loud', body: 'Record yourself answering three interview questions. Watch it once. Fix one thing.' },
  { icon: '⏱️', title: 'Match-day is a timeline', body: 'Everything runs on a run-sheet. Learn to think in minutes, not hours.' },
  { icon: '💬', title: 'Ask better questions', body: '"What does a normal week look like?" beats "Any openings?" every single time.' },
  { icon: '🪜', title: 'Internships compound', body: 'Your first role won\'t be your dream role. It\'s the ladder to it.' },
  { icon: '🧩', title: 'Learn one tool well', body: 'Excel, Canva or a CRM. Being the person who\'s fast at one tool gets you kept on.' },
  { icon: '🌍', title: 'Look beyond cricket', body: 'Football, kabaddi, esports, marathons. Some of the fastest-growing roles are outside cricket.' },
  { icon: '🙋', title: 'Say yes to grunt work', body: 'Carrying boxes at 6am is how people learn who to trust with bigger jobs.' },
  { icon: '📝', title: 'Write down what you learn', body: 'After every event or call, note three things. That notebook becomes your interview stories.' },
  { icon: '🔁', title: 'Stay in touch', body: 'A short "hope the league went well" message keeps doors open months later.' },
  { icon: '🧭', title: 'Get a second opinion', body: 'Talk your plan through with someone already in the industry before you commit a year to it.' },
  { icon: '🎁', title: 'Gift yourself clarity', body: 'A 30-minute 1:1 with Krish can save months of guessing. XMAS500 makes it ₹999.' },
  { icon: '⭐', title: 'Set 3 goals for 2027', body: 'One skill, one connection, one application a week. Small, specific, trackable.' },
  { icon: '🎄', title: 'Christmas Eve', body: 'Last door! XMAS500 stays live till 31 Dec. Book your Clarity Call and start 2027 with a plan.' },
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
// Day-of-month in IST if it's December 2026, else 0 (before) / 25 (after).
function adventDay(now = Date.now()) {
  if (now < Date.parse(XMAS_STARTS_AT)) return 0;
  const ist = new Date(now + IST_OFFSET_MS);
  if (ist.getUTCFullYear() === 2026 && ist.getUTCMonth() === 11) return ist.getUTCDate();
  return 25;
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useXmasLive() {
  const now = useNow(60000);
  return isXmasLive(now);
}

function splitCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

// ---- Copy-the-code with a confetti burst ----
function burstConfetti(originEl, reduced) {
  if (reduced || !originEl) return;
  const rect = originEl.getBoundingClientRect();
  const colors = ['#F05123', '#B71E60', '#DB117C', '#FFD36E', '#FFFFFF', '#1FA36B'];
  const layer = document.createElement('div');
  layer.className = 'xm-confetti';
  document.body.appendChild(layer);
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 180;
    p.style.left = `${rect.left + rect.width / 2}px`;
    p.style.top = `${rect.top + rect.height / 2}px`;
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 120}px`);
    p.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    p.style.animationDelay = `${Math.random() * 80}ms`;
    layer.appendChild(p);
  }
  setTimeout(() => layer.remove(), 1600);
}

export function CopyCode({ source, size = 'md' }) {
  const [copied, setCopied] = useState(false);
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const copy = async () => {
    try { await navigator.clipboard.writeText(XMAS_CODE); } catch { /* clipboard unavailable — code is visible anyway */ }
    setCopied(true);
    burstConfetti(ref.current, reduced);
    track('xmas_code_copied', { source });
    setTimeout(() => setCopied(false), 2200);
  };
  return (
    <button type="button" ref={ref} onClick={copy} className={`xm-code xm-code--${size}`} aria-label={`Copy coupon code ${XMAS_CODE}`}>
      <span className="xm-code-text">{XMAS_CODE}</span>
      <span className="xm-code-action" aria-live="polite">{copied ? 'Copied! 🎉' : 'Tap to copy'}</span>
    </button>
  );
}

// ---- Snowfall (canvas; off for reduced-motion) ----
export function Snow({ density = 70 }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (reduced) return undefined;
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let w = 0; let h = 0; let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const flakes = Array.from({ length: density }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.6,
      vy: 0.3 + Math.random() * 0.9, phase: Math.random() * Math.PI * 2, a: 0.35 + Math.random() * 0.6,
    }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy; f.phase += 0.012; f.x += Math.sin(f.phase) * 0.45;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.a})`; ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [density, reduced]);
  return <canvas ref={ref} className="xm-snow" aria-hidden="true" />;
}

// ---- Site-wide ribbon (sits at the very top of the nav) ----
export function XmasRibbon() {
  const live = useXmasLive();
  if (!live) return null;
  return (
    <Link to="/christmas" className="xm-ribbon" onClick={() => track('xmas_ribbon_click')}>
      <span className="xm-ribbon-track" aria-hidden="true">
        {Array.from({ length: 2 }).map((_, k) => (
          <span key={k} className="xm-ribbon-run">
            {Array.from({ length: 4 }).map((__, i) => (
              <span key={i} className="xm-ribbon-item">🎄 KORE 360 ADVENT CALENDAR · use code <b>{XMAS_CODE}</b> for ₹500 OFF · open a door every day ✨</span>
            ))}
          </span>
        ))}
      </span>
      <span className="xm-sr">KORE 360 Christmas advent calendar: use code {XMAS_CODE} for ₹500 off the Clarity Call. Open the calendar.</span>
    </Link>
  );
}

// ---- Floating gift button (bottom-centre on mobile, above the FABs) ----
export function XmasGiftFab() {
  const live = useXmasLive();
  const [hidden, setHidden] = useState(false);
  if (!live || hidden) return null;
  return (
    <div className="xm-fab-wrap">
      <Link to="/christmas" className="xm-fab" onClick={() => track('xmas_fab_click')}>
        <span className="xm-fab-gift" aria-hidden="true">🎁</span>
        <span className="xm-fab-text"><b>₹500 OFF</b><small>{XMAS_CODE}</small></span>
      </Link>
      <button type="button" className="xm-fab-x" aria-label="Hide Christmas offer" onClick={() => setHidden(true)}>×</button>
    </div>
  );
}

// ---- Countdown ----
function Countdown({ to, label }) {
  const now = useNow(1000);
  const t = splitCountdown(Date.parse(to) - now);
  return (
    <div className="xm-count" role="timer" aria-label={`${label}: ${t.d} days ${t.h} hours ${t.m} minutes`}>
      <div className="xm-count-label">{label}</div>
      <div className="xm-count-row">
        {[['d', 'days'], ['h', 'hrs'], ['m', 'min'], ['s', 'sec']].map(([k, l]) => (
          <div key={k} className="xm-count-cell">
            <span className="xm-count-num">{String(t[k]).padStart(2, '0')}</span>
            <span className="xm-count-unit">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- The advent calendar ----
const DOOR_TILTS = [-2, 1.5, -1, 2, -1.5, 1, 2.5, -2.5, 0.5, -0.5, 1.8, -1.8, 2.2, -1.2, 0.8, -2.2, 1.2, -0.8, 2.8, -2.8, 1.6, -1.6, 0.4, 0];

export function AdventCalendar({ compact = false }) {
  const now = useNow(30000);
  const today = adventDay(now);
  const [opened, setOpened] = useState(() => {
    try { return JSON.parse(localStorage.getItem('kore_advent_opened') || '[]'); } catch { return []; }
  });
  const [active, setActive] = useState(null); // door number shown in the dialog
  const [shake, setShake] = useState(null);
  const [toast, setToast] = useState('');

  const persist = useCallback((next) => {
    setOpened(next);
    try { localStorage.setItem('kore_advent_opened', JSON.stringify(next)); } catch { /* private mode */ }
  }, []);

  const onDoor = (n) => {
    if (n > today) {
      setShake(n);
      const daysLeft = n - Math.max(today, 0);
      setToast(today === 0 ? `Door ${n} opens on ${n} December 🎄` : `Patience, elf! Door ${n} opens in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`);
      setTimeout(() => setShake(null), 500);
      setTimeout(() => setToast(''), 2600);
      return;
    }
    if (!opened.includes(n)) persist([...opened, n]);
    setActive(n);
    track('xmas_door_open', { door: n });
  };

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setActive(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  const doors = useMemo(() => ADVENT_DOORS.map((d, i) => ({ ...d, n: i + 1 })), []);
  const door = active ? doors[active - 1] : null;

  return (
    <div className={`xm-cal${compact ? ' is-compact' : ''}`}>
      <ol className="xm-doors" aria-label="Advent calendar, 24 doors">
        {doors.map((d, i) => {
          const isOpen = opened.includes(d.n) && d.n <= today;
          const isToday = d.n === today;
          const locked = d.n > today;
          return (
            <li key={d.n} style={{ '--tilt': `${DOOR_TILTS[i]}deg`, '--i': i }}>
              <button
                type="button"
                className={`xm-door${isOpen ? ' is-open' : ''}${isToday ? ' is-today' : ''}${locked ? ' is-locked' : ''}${shake === d.n ? ' is-shake' : ''}`}
                onClick={() => onDoor(d.n)}
                aria-label={locked ? `Door ${d.n}, locked until ${d.n} December` : `Open door ${d.n}: ${d.title}`}
              >
                <span className="xm-door-inside" aria-hidden="true">{d.icon}</span>
                <span className="xm-door-front" aria-hidden="true">
                  <span className="xm-door-num">{d.n}</span>
                  {isToday && <span className="xm-door-today">TODAY</span>}
                  {locked && <span className="xm-door-lock">🔒</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="xm-toast" role="status" aria-live="polite">{toast}</div>

      {door && createPortal(
        <div className="xm-dialog-back" onClick={() => setActive(null)}>
          <div className="xm-dialog" role="dialog" aria-modal="true" aria-labelledby="xm-dialog-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="xm-dialog-x" aria-label="Close" onClick={() => setActive(null)}>×</button>
            <div className="xm-dialog-day">DOOR {door.n} · {door.n} DECEMBER</div>
            <div className="xm-dialog-icon" aria-hidden="true">{door.icon}</div>
            <h3 id="xm-dialog-title" className="xm-dialog-title">{door.title}</h3>
            <p className="xm-dialog-body">{door.body}</p>
            <div className="xm-dialog-gift">
              <span>Your gift behind every door</span>
              <CopyCode source={`door_${door.n}`} />
              <small>₹500 off a 1:1 Clarity Call with Krish · ₹1,499 → ₹999 · valid till 31 Dec</small>
            </div>
            <Link to="/education/clarity-call" className="xm-btn xm-btn--primary" onClick={() => track('xmas_door_cta', { door: door.n })}>Book my Clarity Call →</Link>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

// ---- Big promo block used on Home, Education and /christmas ----
export function XmasPromo({ source, showCalendar = true, headingId = 'xm-promo-title' }) {
  const live = useXmasLive();
  const now = useNow(60000);
  if (!live) return null;
  const before = now < Date.parse(XMAS_STARTS_AT);
  return (
    <section className="xm-promo" aria-labelledby={headingId}>
      <Snow />
      <div className="xm-aurora" aria-hidden="true" />
      <div className="xm-lights" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, i) => <i key={i} style={{ '--i': i }} />)}
      </div>
      <div className="xm-promo-inner">
        <div className="xm-promo-head">
          <div className="xm-eyebrow">🎄 KORE 360 ADVENT CALENDAR</div>
          <h2 id={headingId} className="xm-title">
            <span className="xm-title-a">24 days.</span>
            <span className="xm-title-b">24 doors.</span>
            <span className="xm-title-c">₹500 off.</span>
          </h2>
          <p className="xm-lede">
            A new sports-career tip behind every door, 1 to 24 December. And every door hides the same gift: <b>₹500 off</b> a 1:1 Clarity Call with Krish. Live right now.
          </p>
          <div className="xm-price">
            <span className="xm-price-was">₹1,499</span>
            <span className="xm-price-now">₹999</span>
            <span className="xm-price-tag">with {XMAS_CODE}</span>
          </div>
          <CopyCode source={source} size="lg" />
          <div className="xm-ctas">
            <Link to="/education/clarity-call" className="xm-btn xm-btn--primary" onClick={() => track('xmas_promo_cta', { source })}>Book for ₹999 →</Link>
            {!showCalendar && <Link to="/christmas" className="xm-btn xm-btn--ghost">Open the advent calendar 🎁</Link>}
          </div>
          {before ? <Countdown to={XMAS_STARTS_AT} label="Door 1 opens in" /> : <Countdown to={XMAS_ENDS_AT} label="XMAS500 ends in" />}
        </div>
        {showCalendar && <AdventCalendar />}
      </div>
    </section>
  );
}

// ---- Slim strip for the Clarity Call page / booking modal ----
export function XmasStrip({ onApply }) {
  const live = useXmasLive();
  if (!live) return null;
  return (
    <div className="xm-strip">
      <span className="xm-strip-emoji" aria-hidden="true">🎁</span>
      <span className="xm-strip-text">Christmas offer: use <b>{XMAS_CODE}</b> at checkout for <b>₹500 off</b> (₹1,499 → ₹999)</span>
      {onApply ? (
        <button type="button" className="xm-strip-btn" onClick={onApply}>Apply {XMAS_CODE}</button>
      ) : (
        <CopyCode source="clarity_strip" size="sm" />
      )}
    </div>
  );
}

export { XMAS_CODE, XMAS_ENDS_AT };
