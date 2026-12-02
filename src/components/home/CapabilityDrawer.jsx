import { useEffect, useRef, useState } from 'react';
import EventBriefForm from './EventBriefForm.jsx';
import { track } from '../../lib/analytics.js';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const EXIT_MS = 320;

function CloseIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>;
}

// Right-hand drawer (full-screen sheet on phones) for one capability.
// The enquiry form replaces the drawer's content in place — no second modal.
// `capability` null = closed; the drawer animates out before unmounting.
export default function CapabilityDrawer({ capability, onClose }) {
  const [shown, setShown] = useState(capability);
  const [closing, setClosing] = useState(false);
  const [view, setView] = useState('detail'); // detail | form | sent
  const panelRef = useRef(null);
  const bodyRef = useRef(null);

  // Keep the last capability on screen while the exit animation runs.
  useEffect(() => {
    if (capability) {
      setShown(capability);
      setClosing(false);
      setView('detail');
      return undefined;
    }
    if (!shown) return undefined;
    setClosing(true);
    const t = setTimeout(() => { setShown(null); setClosing(false); }, EXIT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capability]);

  const open = Boolean(shown);

  // Scroll lock, Escape, focus trap.
  useEffect(() => {
    if (!open) return undefined;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      const panel = panelRef.current;
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); html.style.overflow = prev; };
  }, [open, onClose]);

  // Move focus to the heading of each view and reset the drawer's scroll.
  useEffect(() => {
    if (!open || closing) return;
    bodyRef.current?.scrollTo?.(0, 0);
    const h = panelRef.current?.querySelector('[data-drawer-focus]');
    h?.focus({ preventScroll: true });
  }, [open, closing, view, shown?.id]);

  if (!shown) return null;
  const c = shown;
  const titleId = `cap-drawer-${c.id}`;

  const startEnquiry = () => {
    setView('form');
    track('homepage_capability_enquiry_start', { capability_id: c.id, capability_name: c.name });
  };

  return (
    <div className={`h3-drawer-root ${closing ? 'is-closing' : 'is-open'}`} data-lenis-prevent>
      <div className="h3-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} className="h3-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="h3-drawer-bar">
          {view === 'form' ? (
            <button type="button" className="h3-drawer-back" onClick={() => setView('detail')}>
              <span aria-hidden="true">←</span> Back to Capability
            </button>
          ) : (
            <span className="h3-drawer-crumb">{c.num} / 12 · What we deliver</span>
          )}
          <button type="button" className="h3-drawer-close" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div ref={bodyRef} className="h3-drawer-body">
          {view === 'detail' && (
            <article className="h3-drawer-view">
              <div className="h3-drawer-img">
                <img src={c.image} alt={c.imageAlt} width="800" height="600" decoding="async" />
              </div>
              <p className="h3-drawer-num">{c.num}</p>
              <h2 id={titleId} className="h3-drawer-title" tabIndex={-1} data-drawer-focus>{c.name}</h2>
              <p className="h3-drawer-overview">{c.overview}</p>
              <h3 className="h3-drawer-sub">WHAT THIS COVERS</h3>
              <ul className="h3-drawer-list">
                {c.covers.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p className="h3-drawer-scope">{c.disclaimer}{c.note ? ` ${c.note}` : ''}</p>
              <button type="button" className="h3-btn h3-btn--primary h3-btn--block" onClick={startEnquiry}>
                Enquire About This <span aria-hidden="true" className="h3-arrow">→</span>
              </button>
            </article>
          )}

          {view === 'form' && (
            <div className="h3-drawer-view">
              <h2 id={titleId} className="h3-drawer-title" tabIndex={-1} data-drawer-focus>LET&apos;S DISCUSS YOUR EVENT.</h2>
              <p className="h3-drawer-overview">Tell us a little about what you&apos;re planning. We&apos;ll connect with you to understand the details.</p>
              <EventBriefForm capability={c} source={{ card: c.num, cta: 'drawer_enquire' }} onSent={() => setView('sent')} />
            </div>
          )}

          {view === 'sent' && (
            <div className="h3-drawer-view h3-drawer-sent" role="status">
              <span className="h3-sent-icon" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              <h2 id={titleId} className="h3-drawer-title" tabIndex={-1} data-drawer-focus>THANK YOU. WE&apos;VE RECEIVED YOUR BRIEF.</h2>
              <p className="h3-drawer-overview">We&apos;ll review your enquiry and reach out using the contact details provided.</p>
              <button type="button" className="h3-btn h3-btn--ghost" onClick={onClose}>Close</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
