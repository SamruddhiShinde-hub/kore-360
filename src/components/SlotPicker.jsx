import { useEffect, useMemo, useRef, useState } from 'react';
import { LINKS } from '../data.js';
import { track } from '../lib/analytics.js';
import '../booking.css';

const DAYS_WINDOW = 21;
const VISIBLE_DAYS = 5;

function ArrowIcon({ dir = 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: dir === 'left' ? 'rotate(180deg)' : 'none' }}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

const timeFmt = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const slotShort = (iso) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

// Day strip + time grid for individually scheduled sessions (Clarity Call).
// Controlled: the parent owns the selected slot, so it survives the details
// dialog being closed and reopened.
//
// Mobile: the fixed bottom bar is always usable. Before a time is picked it
// reads "Choose a time · ₹X" and jumps to the first open time; after, it reads
// "Continue with <day, time>". Availability shown is real (no simulated
// "booked" slots — see SIMULATED_BOOKED_SLOTS in api/_lib/config.js).
export default function SlotPicker({ sessionId, value, onChange, onContinue, priceLabel, refreshKey = 0, notice, id = 'choose-time' }) {
  const [daysData, setDaysData] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [dayWindowStart, setDayWindowStart] = useState(0);
  const [selectedDate, setSelectedDate] = useState(null);
  const [retry, setRetry] = useState(0);
  const gridRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setDaysData(null);
    setLoadError(false);
    const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    fetch(`/api/availability-range?sessionId=${encodeURIComponent(sessionId)}&start=${todayKey}&days=${DAYS_WINDOW}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data) => {
        if (cancelled) return;
        const days = data.days || [];
        setDaysData(days);
        // Keep the chosen day if it still has times; otherwise the first open day.
        const keep = value && days.find((d) => d.date === new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) && d.slots.includes(value));
        const idx = keep ? days.indexOf(keep) : days.findIndex((d) => d.slots.length > 0);
        if (idx >= 0) {
          setSelectedDate(days[idx].date);
          setDayWindowStart(Math.max(0, Math.min(idx, days.length - VISIBLE_DAYS)));
        }
        if (value && !keep) onChange(null); // previously chosen time is gone
      })
      .catch(() => { if (!cancelled) { setDaysData([]); setLoadError(true); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, refreshKey, retry]);

  // Picker actually seen (not just mounted below the fold).
  useEffect(() => {
    const el = cardRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { track('slot_picker_viewed', { item_id: sessionId }); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [sessionId]);

  const daySlots = useMemo(() => {
    const day = daysData?.find((d) => d.date === selectedDate);
    if (!day) return [];
    const available = (day.slots || []).map((time) => ({ time, booked: false }));
    const booked = (day.bookedSlots || []).map((time) => ({ time, booked: true }));
    return [...available, ...booked].sort((a, b) => new Date(a.time) - new Date(b.time));
  }, [daysData, selectedDate]);

  const anyOpen = daysData?.some((d) => d.slots.length > 0);
  const visibleDays = daysData ? daysData.slice(dayWindowStart, dayWindowStart + VISIBLE_DAYS) : [];

  const pick = (time) => {
    onChange(time);
    track('slot_selected', { item_id: sessionId });
  };

  // Bottom-bar/first action: no time yet → bring the times into view and
  // focus the first open one; otherwise continue to details.
  const primary = () => {
    if (value) { onContinue(value); return; }
    const target = gridRef.current?.querySelector('button:not([disabled])') || cardRef.current;
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => target?.focus({ preventScroll: true }), 400);
  };

  const primaryLabel = value ? `Continue with ${slotShort(value)}` : `Choose a time${priceLabel ? ` · ${priceLabel}` : ''}`;

  return (
    <div ref={cardRef} id={id} className="desktop-sticky-card sp-card" style={{ position: 'sticky', top: '24px', scrollMarginTop: '16px' }}>
      <div className="sp-head">
        <div>
          <h2 className="sp-title">Choose a time</h2>
          <p className="sp-tz">All times in IST (India, GMT+5:30)</p>
        </div>
        {daysData && daysData.length > VISIBLE_DAYS && (
          <div className="sp-nav">
            <button type="button" onClick={() => setDayWindowStart((v) => Math.max(0, v - VISIBLE_DAYS))} disabled={dayWindowStart === 0} aria-label="Earlier days"><ArrowIcon dir="left" /></button>
            <button type="button" onClick={() => setDayWindowStart((v) => Math.min(daysData.length - VISIBLE_DAYS, v + VISIBLE_DAYS))} disabled={dayWindowStart + VISIBLE_DAYS >= daysData.length} aria-label="Later days"><ArrowIcon /></button>
          </div>
        )}
      </div>

      {notice && <div className="bk-notice bk-notice--price" role="alert" style={{ marginBottom: '14px' }}>{notice}</div>}

      {!daysData ? (
        <p className="sp-empty" aria-live="polite">Loading open times…</p>
      ) : loadError ? (
        <div className="sp-empty">
          <p>We couldn't load open times. Check your connection and <button type="button" className="bk-link" onClick={() => setRetry((n) => n + 1)}>try again</button>.</p>
        </div>
      ) : !anyOpen ? (
        <div className="sp-empty">
          <p><strong>No times open in the next three weeks.</strong> Message Krish on WhatsApp and he'll suggest a time that works.</p>
          <a className="bk-pay sp-wa" href={`${LINKS.whatsapp}?text=${encodeURIComponent('Hi Krish, I\'d like to book a Clarity Call but no times are showing. Could you suggest one?')}`} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
        </div>
      ) : (
        <>
          <div className="sp-days" role="group" aria-label="Day">
            {visibleDays.map((d) => {
              const date = new Date(`${d.date}T00:00:00+05:30`);
              const isSelected = d.date === selectedDate;
              const open = d.slots.length;
              return (
                <button key={d.date} type="button" disabled={!open} aria-pressed={isSelected} onClick={() => setSelectedDate(d.date)} className={`sp-day${isSelected ? ' is-on' : ''}`}>
                  <span className="sp-day-wd">{date.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' })}</span>
                  <span className="sp-day-d">{date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}</span>
                  <span className="sp-day-n">{open ? `${open} open` : 'Full'}</span>
                </button>
              );
            })}
          </div>

          <div ref={gridRef} className="sp-times" role="group" aria-label="Time">
            {daySlots.length === 0 && <p className="sp-empty">No open times this day. Try another day.</p>}
            {daySlots.map(({ time, booked }) => (
              <button key={time} type="button" disabled={booked} aria-pressed={value === time} onClick={() => pick(time)} className={`sp-time${value === time ? ' is-on' : ''}`}>
                {timeFmt(time)}
                {booked && <span className="sp-time-b">Taken</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {daysData && anyOpen && (
        <div className="sticky-cta-mobile sp-cta">
          <button type="button" className="bk-pay sp-primary" onClick={primary}>{primaryLabel}</button>
        </div>
      )}
    </div>
  );
}
