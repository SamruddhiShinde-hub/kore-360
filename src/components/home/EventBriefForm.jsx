import { useId, useRef, useState } from 'react';
import { BRIEF_EVENT_TYPES } from '../../homeContent.js';
import { track } from '../../lib/analytics.js';
import { getUtm } from '../../lib/attribution.js';

// Short first-contact event brief. Posts to the existing
// /api/submit-league-enquiry endpoint (form: 'brief'), which writes the lead
// to the "Event Enquiries" sheet and emails the team. Success is shown only
// after the server confirms; analytics never receive contact details.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_VALID_REGEX = /^\+?[0-9][0-9\s\-()]{6,19}$/;
const EMPTY = { fullName: '', email: '', phone: '', eventType: '', message: '', organization: '', location: '', eventDate: '', budget: '', website: '' };
const FIELD_ORDER = ['fullName', 'email', 'phone', 'eventType', 'message'];

function validate(v) {
  const e = {};
  if (!v.fullName.trim()) e.fullName = 'Please enter your name.';
  if (!v.email.trim()) e.email = 'Please enter your email address.';
  else if (!EMAIL_REGEX.test(v.email.trim())) e.email = 'Please enter a valid email, e.g. name@company.com.';
  const digits = v.phone.replace(/\D/g, '');
  if (!v.phone.trim()) e.phone = 'Please enter a phone or WhatsApp number.';
  else if (!PHONE_VALID_REGEX.test(v.phone.trim()) || digits.length < 7 || digits.length > 15) e.phone = 'Please include the country code, e.g. +91 98765 43210.';
  if (!v.eventType) e.eventType = 'Please choose the type of event.';
  if (v.message.trim().length < 10) e.message = 'A sentence or two about the event helps us prepare.';
  return e;
}

export default function EventBriefForm({ capability, source, onSent }) {
  const uid = useId();
  const formRef = useRef(null);
  const busy = useRef(false);
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | error
  const [serverError, setServerError] = useState('');
  const [showMore, setShowMore] = useState(false);
  const id = (n) => `${uid}-${n}`;

  const set = (n) => (e) => {
    const value = e.target.value;
    setV((x) => ({ ...x, [n]: value }));
    if (errors[n]) setErrors((x) => ({ ...x, [n]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    const found = validate(v);
    setErrors(found);
    const first = FIELD_ORDER.find((f) => found[f]);
    if (first) { formRef.current?.querySelector(`[name="${first}"]`)?.focus(); return; }

    busy.current = true;
    setStatus('sending');
    setServerError('');
    track('event_enquiry_submit', { source: source.card ? 'homepage_capability' : 'homepage', capability_id: capability?.id || '', event_type: v.eventType });
    try {
      const res = await fetch('/api/submit-league-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: 'brief',
          ...v,
          capabilityId: capability?.id || '',
          capabilityName: capability?.name || '',
          sourceRoute: `${window.location.pathname}${window.location.search}`,
          sourceCard: source.card || '',
          sourceCta: source.cta || '',
          pageUrl: window.location.href.split(/[?#]/)[0],
          utm: getUtm(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        if (data.fields) {
          const mapped = {};
          Object.keys(data.fields).forEach((f) => { mapped[f] = 'Please check this field.'; });
          setErrors(mapped);
        }
        throw new Error(data.error || "We couldn't send your brief just now. Please try again, or message us on WhatsApp.");
      }
      track('event_enquiry_success', { lead_type: 'event_brief', capability_id: capability?.id || '', event_type: v.eventType });
      onSent();
    } catch (err) {
      setStatus('error');
      setServerError(err.message);
      track('event_enquiry_failed', { lead_type: 'event_brief' });
    } finally {
      busy.current = false;
    }
  };

  const fp = (n, extra = {}) => ({
    id: id(n), name: n, value: v[n], onChange: set(n), className: 'h3-input',
    'aria-invalid': errors[n] ? 'true' : 'false',
    'aria-describedby': errors[n] ? id(`${n}-err`) : undefined,
    ...extra,
  });
  const err = (n) => (errors[n] ? <p id={id(`${n}-err`)} className="h3-field-error">{errors[n]}</p> : null);
  const label = (n, text, required) => (
    <label htmlFor={id(n)} className="h3-label">
      {text}{required ? <span className="h3-req" aria-hidden="true"> *</span> : <span className="h3-optional"> (optional)</span>}
    </label>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="h3-form">
      {capability && (
        <p className="h3-form-context">
          <span className="h3-form-context-label">Enquiring about</span>
          <span>{capability.num} · {capability.name}</span>
        </p>
      )}
      <div className="h3-field">{label('fullName', 'Your Name', true)}<input {...fp('fullName', { type: 'text', autoComplete: 'name', required: true })} />{err('fullName')}</div>
      <div className="h3-field">{label('email', 'Email Address', true)}<input {...fp('email', { type: 'email', autoComplete: 'email', inputMode: 'email', required: true })} />{err('email')}</div>
      <div className="h3-field">{label('phone', 'Phone / WhatsApp', true)}<input {...fp('phone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '+91 98765 43210', required: true })} />{err('phone')}</div>
      <div className="h3-field">
        {label('eventType', 'Event Type', true)}
        <select {...fp('eventType', { required: true })}>
          <option value="" disabled>Select the type of event</option>
          {BRIEF_EVENT_TYPES.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        {err('eventType')}
      </div>
      <div className="h3-field">
        {label('message', 'Tell Us About Your Event', true)}
        <textarea {...fp('message', { rows: 4, maxLength: 3000, required: true, placeholder: 'What are you planning? e.g. a 6-team corporate cricket league in Pune, around 400 guests, finals in March.' })} />
        {err('message')}
      </div>

      <button type="button" className="h3-more" aria-expanded={showMore} aria-controls={id('more')} onClick={() => setShowMore((s) => !s)}>
        {showMore ? '− Hide' : '+ Add'} company, location and date <span className="h3-optional">(optional)</span>
      </button>
      <div id={id('more')} hidden={!showMore} className="h3-form-more">
        <div className="h3-field">{label('organization', 'Company / Organization')}<input {...fp('organization', { type: 'text', autoComplete: 'organization' })} /></div>
        <div className="h3-field">{label('location', 'Event Location')}<input {...fp('location', { type: 'text', placeholder: 'City' })} /></div>
        <div className="h3-field">{label('eventDate', 'Expected Event Date or Month')}<input {...fp('eventDate', { type: 'text', placeholder: 'e.g. March 2027, or “not decided yet”' })} /></div>
        <div className="h3-field">
          {label('budget', 'Indicative Budget')}
          <select {...fp('budget')}>
            <option value="">Prefer to discuss later</option>
            {['Under ₹10 lakh', '₹10–25 lakh', '₹25 lakh – ₹1 crore', 'Above ₹1 crore'].map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>

      {/* Honeypot — off-screen, out of the tab order. */}
      <div aria-hidden="true" className="h3-hp">
        <label htmlFor={id('website')}>Website</label>
        <input id={id('website')} name="website" type="text" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} />
      </div>

      {status === 'error' && <p role="alert" className="h3-server-error">{serverError}</p>}

      <button type="submit" className="h3-btn h3-btn--primary h3-btn--block" disabled={status === 'sending'} aria-busy={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : <>Send My Event Brief <span aria-hidden="true" className="h3-arrow">→</span></>}
      </button>
      <p className="h3-form-fine">Fields marked * are required. We use these details only to respond to your enquiry.</p>
    </form>
  );
}
