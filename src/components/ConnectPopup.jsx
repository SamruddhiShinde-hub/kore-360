import { useEffect, useState } from 'react';
import { WEB3FORMS_ACCESS_KEY } from '../data.js';
import { track } from '../lib/analytics.js';
import { hasConsent } from '../lib/consent.js';

const SHOW_DELAY_MS = 8000;
const OPEN_EVENT = 'kore-open-connect-popup';
const CLARITY_PATH = '/education/clarity-call';
const QUIET_PATHS = [/^\/work/, /^\/about/, /^\/christmas/, /^\/education\/(clarity-call|ebook|live-webinar)/, /^\/booking-confirmed/, /^\/events/, /^\/contact/];

// True when the very first page of this browser session is the Clarity Call
// landing page — i.e. it's where ConnectPopup itself first mounts, since
// that only happens once per full page load. Deliberately ignores
// document.referrer entirely: whatever the source (WhatsApp, Instagram, a
// Google ad, a typed URL, anything), landing straight on this page means the
// lead-capture popup would compete with the page's own booking CTA.
function isDirectClarityLanding() {
  return window.location.pathname.replace(/\/$/, '') === CLARITY_PATH;
}

// Digits, spaces, +, -, and parentheses only — allows "with country code" input like "+91 98765 43210".
const PHONE_CHARS_REGEX = /^[0-9+\-\s()]*$/;
const PHONE_VALID_REGEX = /^\+?[0-9][0-9\s\-()]{6,19}$/;

// Lets any button elsewhere in the app (e.g. Events page's "Get in
// touch" cards) open this same modal on click, without needing to lift its
// state up through the tree — ConnectPopup is mounted once at the App root.
// "Already seen this session" is a functional-cookie use: persisted to
// sessionStorage only with that consent, otherwise remembered in memory
// until the next full page load.
let seenInMemory = false;
function markSeen() {
  seenInMemory = true;
  if (!hasConsent('functional')) return;
  try { sessionStorage.setItem('kore-connect-popup-seen', '1'); } catch { /* storage unavailable */ }
}

export function openConnectPopup() {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export default function ConnectPopup() {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappError, setWhatsappError] = useState('');

  const handleWhatsappChange = (e) => {
    const value = e.target.value;
    if (!PHONE_CHARS_REGEX.test(value)) {
      setWhatsappError('Only numbers are allowed, e.g. +91 98765 43210.');
      return;
    }
    setWhatsappError('');
    setWhatsapp(value);
  };

  useEffect(() => {
    let alreadyHandled = seenInMemory;
    try {
      alreadyHandled = alreadyHandled || sessionStorage.getItem('kore-connect-popup-seen') === '1';
    } catch { /* storage unavailable */ }
    if (alreadyHandled) return;
    if (isDirectClarityLanding()) return;

    // The ambient popup never interrupts a purchase or enquiry: skip it on
    // checkout/campaign/B2B paths, and if any dialog is already open when
    // the timer fires (booking details, event enquiry, door tip).
    const timer = setTimeout(() => {
      if (QUIET_PATHS.some((re) => re.test(window.location.pathname))) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      setVisible(true);
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // A deliberate click should always open the modal, even if the ambient
  // auto-popup already showed (and was dismissed) once this session.
  useEffect(() => {
    const onOpen = () => setVisible(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const close = () => {
    setVisible(false);
    markSeen();
  };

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
        markSeen();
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
      role="dialog"
      aria-modal="true"
      aria-label="Connect with KORE 360"
      onClick={close}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative', width: '100%', maxWidth: '420px', background: 'var(--surface)',
          border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '16px', padding: '32px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
        }}
      >
        <button
          onClick={close}
          aria-label="Close"
          style={{ position: 'absolute', top: '14px', right: '14px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '20px', lineHeight: 1, padding: '4px' }}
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
