import { useEffect, useRef, useState } from 'react';
import EventBriefForm from './EventBriefForm.jsx';
import { track } from '../../lib/analytics.js';
import { whatsappHref } from '../WhatsAppCta.jsx';

const waMessage = (name) => `Hi KORE 360 team, I'd like to enquire about your ${name} services for an upcoming event.`;

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm5.79 14.06c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.28-.68-2.78-1.1-4.54-3.95-4.68-4.13-.13-.18-1.12-1.49-1.12-2.85 0-1.35.71-2.02.96-2.29.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.48.24.56.8 1.94.87 2.08.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.28-.12.56.16.27.71 1.17 1.53 1.9 1.05.93 1.93 1.22 2.21 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.34Z" />
    </svg>
  );
}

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
                <img src={c.image} alt={c.imageAlt} width="800" height="800" decoding="async" />
              </div>
              <p className="h3-drawer-num">{c.num}</p>
              <h2 id={titleId} className="h3-drawer-title" tabIndex={-1} data-drawer-focus>{c.name}</h2>
              <p className="h3-drawer-overview">{c.overview}</p>
              <h3 className="h3-drawer-sub">WHAT THIS COVERS</h3>
              <ul className="h3-drawer-list">
                {c.covers.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p className="h3-drawer-scope">{c.disclaimer}{c.note ? ` ${c.note}` : ''}</p>
            </article>
          )}

          {view === 'form' && (
            <div className="h3-drawer-view">
              <h2 id={titleId} className="h3-drawer-title" tabIndex={-1} data-drawer-focus>LET&apos;S DISCUSS YOUR EVENT.</h2>
              <p className="h3-drawer-overview">Tell us a little about what you&apos;re planning. We&apos;ll connect with you to understand the details.</p>
              <EventBriefForm capability={c} source={{ card: c.num, cta: 'drawer_enquire' }} onSent={() => setView('sent')} />
              <p className="h3-form-alt">
                Prefer to talk it through?{' '}
                <a
                  href={whatsappHref(waMessage(c.name))} target="_blank" rel="noopener noreferrer"
                  onClick={() => track('capability_whatsapp_click', { capability_id: c.id, capability_name: c.name, from: 'form' })}
                >
                  <WhatsAppIcon /> Chat With Us<span className="sr-only"> on WhatsApp (opens WhatsApp)</span>
                </a>
              </p>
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
        {/* Two CTAs in a fixed footer, outside the scroll area, so both stay
            visible and tappable however long the capability list is. */}
        {view === 'detail' && (
          <div className="h3-drawer-actions">
            <button type="button" className="h3-btn h3-btn--primary" onClick={startEnquiry}>
              Enquire About This <span aria-hidden="true" className="h3-arrow">→</span>
            </button>
            <a
              href={whatsappHref(waMessage(c.name))} target="_blank" rel="noopener noreferrer"
              className="h3-btn h3-btn--wa"
              onClick={() => track('capability_whatsapp_click', { capability_id: c.id, capability_name: c.name })}
            >
              <WhatsAppIcon /> Chat With Us<span className="sr-only"> on WhatsApp about {c.name} (opens WhatsApp)</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
