import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { WEB3FORMS_ACCESS_KEY } from '../data.js';
import { track } from '../lib/analytics.js';
import { getConsent, onConsentChange } from '../lib/consent.js';

// ---- Automatic "Let's connect" popup: Education only ----
// The popup can still be opened deliberately from anywhere (openConnectPopup),
// but it only ever opens BY ITSELF on Education pages, never on the homepage,
// Events, Work, About, Talent, Contact, legal pages or any purchase/booking
// screen. Once a visitor closes it (or submits it) it never auto-opens again
// in this browser profile.
const OPEN_EVENT = 'kore-open-connect-popup';
const ENGAGED_MS = 7000;      // ~7 s of visible time on an eligible page…
const SCROLL_THRESHOLD = 0.4; // …or 40% of the page scrolled, whichever is first

// Versioned, first-party, no identifiers: it only records the visitor's own
// "don't show this again" choice, so it is kept as a strictly-necessary
// preference (same as the cookie-consent record itself).
export const DISMISS_KEY = 'kore360_education_connect_dismissed_v1';

// Booking, purchase, reader and thank-you screens under /education never get it.
const EXCLUDED_PREFIXES = [
  '/education/clarity-call',
  '/education/ebook',
  '/education/live-webinar',
  '/education/college-guidance',
];

export function isAutoPopupRoute(pathname) {
  const p = (pathname || '').replace(/\/+$/, '') || '/';
  if (p !== '/education' && !p.startsWith('/education/')) return false;
  return !EXCLUDED_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));
}

let dismissedInMemory = false;
function isDismissed() {
  if (dismissedInMemory) return true;
  try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
}
function markDismissed() {
  dismissedInMemory = true;
  try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* storage unavailable: remembered until reload */ }
}

// Don't interrupt someone mid-form, or stack over another dialog (cookie
// preferences, an enquiry modal) or the cookie banner.
function pageIsBusy() {
  const a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) return true;
  if (document.querySelector('[aria-modal="true"]')) return true;
  return getConsent() == null; // banner still showing
}

// Digits, spaces, +, -, and parentheses only — allows "with country code" input like "+91 98765 43210".
const PHONE_CHARS_REGEX = /^[0-9+\-\s()]*$/;
const PHONE_VALID_REGEX = /^\+?[0-9][0-9\s\-()]{6,19}$/;

// Lets any button elsewhere in the app open this same modal on click,
// without lifting state — ConnectPopup is mounted once at the App root.
export function openConnectPopup() {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export default function ConnectPopup() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  const [auto, setAuto] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappError, setWhatsappError] = useState('');
  const [consentTick, setConsentTick] = useState(0);
  const panelRef = useRef(null);

  const handleWhatsappChange = (e) => {
    const value = e.target.value;
    if (!PHONE_CHARS_REGEX.test(value)) {
      setWhatsappError('Only numbers are allowed, e.g. +91 98765 43210.');
      return;
    }
    setWhatsappError('');
    setWhatsapp(value);
  };

  // Re-arm once the cookie banner is answered.
  useEffect(() => onConsentChange(() => setConsentTick((n) => n + 1)), []);

  // Automatic trigger — eligible routes only, after real engagement.
  useEffect(() => {
    if (!isAutoPopupRoute(pathname) || isDismissed() || visible) return undefined;
    let shown = false;
    let visibleMs = 0;
    let last = Date.now();
    const tryShow = () => {
      if (shown || isDismissed()) return;
      if (pageIsBusy()) return; // checked again on the next tick
      shown = true;
      setAuto(true);
      setVisible(true);
      track('connect_popup_auto_shown', { page_path: pathname });
    };
    const tick = setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === 'visible') visibleMs += now - last;
      last = now;
      if (visibleMs >= ENGAGED_MS) tryShow();
    }, 500);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= SCROLL_THRESHOLD && visibleMs >= 2000) tryShow();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearInterval(tick); window.removeEventListener('scroll', onScroll); };
  }, [pathname, visible, consentTick]);

  // Leaving Education closes an auto-opened popup the visitor hasn't touched
  // (without counting as a dismissal).
  useEffect(() => {
    if (visible && auto && !isAutoPopupRoute(pathname) && status === 'idle') {
      setVisible(false);
      setAuto(false);
    }
  }, [pathname, visible, auto, status]);

  // A deliberate click always opens it, on any page, dismissed or not.
  useEffect(() => {
    const onOpen = () => { setAuto(false); setVisible(true); };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const close = () => {
    setVisible(false);
    setAuto(false);
    markDismissed();
  };

  // Escape closes; focus moves in and is kept inside while open.
  useEffect(() => {
    if (!visible) return undefined;
    const opener = document.activeElement;
    const panel = panelRef.current;
    panel?.querySelector('input, button')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll('button, input, textarea, a[href]')].filter((el) => !el.disabled);
      if (!items.length) return;
      const first = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (opener && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!PHONE_VALID_REGEX.test(whatsapp.trim())) {
      setWhatsappError('Please enter a valid phone number, with country code.');
      return;
    }
    setStatus('sending');
    setError('');
    const form = e.target;
    const payload = {
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: 'New connect request from KORE 360 website',
      from_name: 'KORE 360 website',
      name: form.name.value,
      whatsapp,
      message: form.reason.value,
    };
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setStatus('sent');
        track('generate_lead', { method: 'whatsapp_form' });
        // Best-effort: the email above is the actual delivery — a hiccup
        // saving to the sheet shouldn't stop the user from seeing "sent".
        fetch('/api/submit-connect-lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: form.name.value, whatsapp, reason: form.reason.value }),
        }).catch(() => {});
        markDismissed();
      } else {
        setStatus('error');
        setError(data.message || 'Something went wrong. Please try again.');
      }
    } catch {
      setStatus('error');
      setError('Something went wrong. Please try again.');
    }
  };

  if (!visible) return null;

  return (
    <div
      onClick={close}
      data-lenis-prevent
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Connect with KORE 360"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative', width: '100%', maxWidth: '420px', background: 'var(--surface)',
          border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '16px', padding: '32px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
        }}
      >
        <button
          onClick={close}
          type="button"
          aria-label="Close"
          style={{ position: 'absolute', top: '8px', right: '8px', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '24px', lineHeight: 1, padding: 0 }}
        >
          ×
        </button>

        {status === 'sent' ? (
          <>
            <div style={{ fontWeight: 900, fontSize: '22px', marginBottom: '10px' }}>Got it, thanks!</div>
            <p style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)', margin: 0, textAlign: 'justify' }}>
              We'll get back to you on WhatsApp shortly.
            </p>
          </>
        ) : (
          <>
            <div style={{ fontWeight: 900, fontSize: '22px', letterSpacing: '-0.01em', marginBottom: '8px' }}>Let's connect</div>
            <p style={{ fontSize: '14.5px', lineHeight: 1.55, color: 'var(--text-muted)', margin: '0 0 22px', textAlign: 'justify' }}>
              Leave your details and we'll reach out on WhatsApp.
            </p>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <input
                name="name" type="text" required placeholder="Your name"
                style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' }}
              />
              <div>
                <input
                  name="whatsapp" type="tel" required placeholder="WhatsApp number, with country code"
                  value={whatsapp} onChange={handleWhatsappChange}
                  aria-invalid={whatsappError ? 'true' : 'false'}
                  style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: `1px solid ${whatsappError ? 'var(--kore-orange-text)' : 'rgba(var(--border-rgb),0.2)'}`, background: 'transparent', color: 'var(--text)' }}
                />
                {whatsappError && (
                  <div style={{ fontSize: '12.5px', color: 'var(--kore-orange-text)', marginTop: '6px' }}>{whatsappError}</div>
                )}
              </div>
              <textarea
                name="reason" required rows={3} placeholder="What would you like to connect about? e.g. course guidance, a speaking request, a partnership idea"
                style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)', resize: 'vertical' }}
              />
              {status === 'error' && (
                <div style={{ fontSize: '13px', color: 'var(--kore-orange-text)' }}>{error}</div>
              )}
              <button
                type="submit" disabled={status === 'sending'} className="btn-accent"
                style={{ fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '13px 22px', borderRadius: '8px', cursor: status === 'sending' ? 'default' : 'pointer', opacity: status === 'sending' ? 0.7 : 1 }}
              >
                {status === 'sending' ? 'Sending…' : 'Send'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
