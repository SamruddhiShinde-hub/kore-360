import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SESSIONS, discountPercent } from '../data.js';
import PageMeta from '../components/PageMeta.jsx';
import { track, priceToNumber } from '../lib/analytics.js';
import '../education.css';
import CheckoutConsent from '../components/CheckoutConsent.jsx';

const EBOOK = SESSIONS.find((s) => s.sessionId === 'ebook');
const ACCENT = 'var(--kore-orange-text)';
// Common domain typos → suggestion shown under the email field, so a mistyped
// address (where the reading link would go) gets caught before payment.
const DOMAIN_FIXES = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.con': 'gmail.com', 'yahoo.co': 'yahoo.com', 'yaho.com': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'icloud.co': 'icloud.com' };
function emailSuggestion(email) {
  const m = /^([^\s@]+)@([^\s@]+)$/.exec(email.trim().toLowerCase());
  if (!m || !DOMAIN_FIXES[m[2]]) return null;
  return `${m[1]}@${DOMAIN_FIXES[m[2]]}`;
}

// Verbatim from Behind the Field (p. 6 and p. 4). Owner to approve before release.
const SAMPLE = {
  role: 'Venue Operations',
  handles: 'Stadium readiness, floodlights, power systems, broadcast lines, internet infrastructure, pitch covers, dressing room setup, branding installation, damage checks.',
  matchDay: 'On the ground from 5am before a single fan walks in. Every facility inspected, every camera point tested, every backup system verified before gates open.',
  start: 'Start broad: Venue Ops or Hospitality as an intern, then specialise. Your job right now is exposure first. Pick any department, get on the ground, then decide.',
};

// Two real sample pages from the book (verbatim), turned on deliberate tap.
const SAMPLE_PAGES = [
  { page: 6, title: SAMPLE.role, rows: [['What it handles', SAMPLE.handles], ['On match day', SAMPLE.matchDay]] },
  { page: 4, title: 'Find your fit: student, no experience', rows: [['Best fit', SAMPLE.start]] },
];
function SamplePager() {
  const [i, setI] = useState(0);
  const pg = SAMPLE_PAGES[i];
  return (
    <figure className="eb-sample" aria-labelledby="eb-sample-title">
      <figcaption className="eb-sample-cap">Sample page {pg.page} of 12, verbatim from the book</figcaption>
      <div key={pg.page} className="eb-sample-page">
        <h2 id="eb-sample-title" className="eb-sample-role">{pg.title}</h2>
        {pg.rows.map(([k, v]) => <p key={k}><strong>{k}:</strong> {v}</p>)}
      </div>
      <button type="button" className="eb-turn" onClick={() => { setI((n) => (n + 1) % SAMPLE_PAGES.length); track('select_content', { content_type: 'ebook_sample', item_id: `page_${SAMPLE_PAGES[(i + 1) % SAMPLE_PAGES.length].page}` }); }}>
        {i === 0 ? 'Turn to another sample page →' : '← Back to the first sample'}
      </button>
    </figure>
  );
}

const fieldLabel = { fontSize: '13px', fontWeight: 700, marginBottom: '-8px' };
const labelStyle = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-faint)', marginBottom: '8px' };

export default function Ebook() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('idle'); // idle | redirecting
  const [errorMsg, setErrorMsg] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    track('view_item', {
      currency: 'INR',
      value: priceToNumber(EBOOK.price),
      items: [{ item_id: EBOOK.sessionId, item_name: EBOOK.name, item_category: 'session', price: priceToNumber(EBOOK.price) }],
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'redirecting') return;
    setErrorMsg('');
    setStatus('redirecting');
    track('begin_checkout', { currency: 'INR', value: priceToNumber(EBOOK.price), items: [{ item_id: 'ebook', item_name: EBOOK.name, item_category: 'ebook', price: priceToNumber(EBOOK.price) }] });
    try {
      const orderRes = await fetch('/api/create-ebook-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName: name, userEmail: email, userPhone: phone }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) throw new Error(orderData.error || 'Could not start order.');

      const linkRes = await fetch('/api/create-payment-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holdId: orderData.holdId, expectedTotalPaise: priceToNumber(EBOOK.price) * 100 }),
      });
      const linkData = await linkRes.json();
      if (!linkRes.ok) throw new Error(linkData.error || 'Could not start payment.');

      track('add_payment_info', {
        currency: 'INR',
        value: priceToNumber(EBOOK.price),
        payment_type: 'razorpay',
        items: [{ item_id: EBOOK.sessionId, item_name: EBOOK.name, item_category: 'session', price: priceToNumber(EBOOK.price) }],
      });
      window.location.href = linkData.url;
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
      setStatus('idle');
    }
  };

  const d = EBOOK.details;

  return (
    <>
      <PageMeta title="Behind the Field — E-book" description={EBOOK.desc} path="/education/ebook" />

      <section className="eb-spread rv-ivory" id="sample" aria-labelledby="eb-title">
        <div className="rv-wrap eb-spread-inner">
          <figure className="eb-cover">
            <img src="/education/ebook-cover.webp" srcSet="/education/ebook-cover-560.webp 560w, /education/ebook-cover.webp 900w" sizes="(max-width: 767px) 92vw, 520px" alt="Cover of Behind the Field by Krish Lalwani: helping you enter the sports industry the right way" width="900" height="746" fetchpriority="high" />
          </figure>
          <div className="eb-spread-copy">
            <p className="rv-eyebrow">E-book by Krish Lalwani</p>
            <h1 id="eb-title" className="rv-h1 eb-title">Behind the Field</h1>
            <p className="rv-lede">{EBOOK.desc}</p>
            <SamplePager />
            <p className="eb-buyline"><strong>{EBOOK.price}</strong> · Read online · Your personal link arrives by email</p>
            <a href="#buy" className="rv-btn rv-btn--primary">Read Behind the Field · {EBOOK.price}</a>
          </div>
        </div>
      </section>

      <div className="rv-ivory"><div style={{ maxWidth: '1200px', margin: '0 auto', padding: '56px 32px 130px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 380px', gap: '48px', alignItems: 'start' }} className="grid-2col">
        <div>
          <div style={labelStyle}>FORMAT</div>
          <p style={{ fontSize: '15.5px', lineHeight: 1.6, color: 'var(--text)', margin: '0 0 24px' }}>{d.format}</p>

          <div style={labelStyle}>WHO IT'S FOR</div>
          <p style={{ fontSize: '15.5px', lineHeight: 1.6, color: 'var(--text)', margin: '0 0 28px' }}>{d.whoFor}</p>

          <div style={labelStyle}>WHAT'S INSIDE</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {d.includes.map((item) => (
              <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '9px', fontSize: '15px', lineHeight: 1.5, color: 'var(--text)' }}>
                <span style={{ color: ACCENT, fontWeight: 900, flex: 'none' }}>✓</span>{item}
              </li>
            ))}
          </ul>

          <p style={{ fontSize: '14.5px', lineHeight: 1.6, fontStyle: 'italic', color: 'var(--text-muted)', borderLeft: `2px solid ${ACCENT}`, paddingLeft: '14px', margin: '0 0 36px' }}>{d.outcome}</p>

          <div className="eb-steps">
            <div style={labelStyle}>HOW BUYING WORKS</div>
            <ol>
              <li>Enter your name, email and phone, and tick the terms.</li>
              <li>Pay {EBOOK.price} securely on Razorpay.</li>
              <li>Your personal reading link arrives by email, usually within a few minutes. It opens in your browser.</li>
            </ol>
            <p>No email after 15 minutes? Check spam, then see <Link to="/education/faq#missing-email">getting your reading link</Link>. Mistyped your email? Contact support with your payment reference and we'll resend it.</p>
          </div>
        </div>

        <div id="buy" className="desktop-sticky-card" style={{ position: 'sticky', top: '88px', scrollMarginTop: '88px' }}>
          <form onSubmit={handleSubmit} style={{ background: 'var(--surface)', border: '1px solid rgba(var(--border-rgb),0.14)', borderRadius: '14px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              {EBOOK.promoActive && (
                <span style={{ fontSize: '15px', color: 'var(--text-faint)', textDecoration: 'line-through' }}>{EBOOK.originalPrice}</span>
              )}
              <span style={{ fontWeight: 900, fontSize: '28px' }}>{EBOOK.price}</span>
              {EBOOK.promoActive && (
                <span style={{ background: 'var(--kore-gradient)', color: '#FFFFFF', fontSize: '12px', fontWeight: 800, letterSpacing: '0.02em', padding: '4px 10px', borderRadius: '999px' }}>{discountPercent(EBOOK.price, EBOOK.originalPrice)}% OFF</span>
              )}
            </div>
            <label htmlFor="eb-name" style={fieldLabel}>Name</label>
            <input
              id="eb-name" type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
              style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' }}
            />
            <label htmlFor="eb-email" style={fieldLabel}>Email (your reading link is sent here)</label>
            <input
              id="eb-email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="off" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)}
              aria-describedby={emailSuggestion(email) ? 'eb-email-fix' : undefined}
              style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' }}
            />
            {emailSuggestion(email) && (
              <p id="eb-email-fix" className="eb-fix" aria-live="polite">
                Did you mean <button type="button" onClick={() => setEmail(emailSuggestion(email))}>{emailSuggestion(email)}</button>?
              </p>
            )}
            <label htmlFor="eb-phone" style={fieldLabel}>Phone</label>
            <input
              id="eb-phone" type="tel" required autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
              style={{ fontFamily: 'inherit', fontSize: '14.5px', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(var(--border-rgb),0.2)', background: 'transparent', color: 'var(--text)' }}
            />

            <CheckoutConsent kind="ebook" checked={termsAccepted} onChange={setTermsAccepted} />

            <button
              type="submit" disabled={status === 'redirecting'} className="btn-accent mobile-inline-cta"
              style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '14px 22px', borderRadius: '8px', cursor: status === 'redirecting' ? 'default' : 'pointer', opacity: status === 'redirecting' ? 0.7 : 1 }}
            >
              {status === 'redirecting' ? 'Opening secure payment…' : `Read Behind the Field · ${EBOOK.price}`}
            </button>

            <div className="sticky-cta-mobile">
              {errorMsg && <div style={{ fontSize: '13px', color: 'var(--kore-orange-text)', marginBottom: '8px' }}>{errorMsg}</div>}
              <button
                type="submit" disabled={status === 'redirecting'} className="btn-accent"
                style={{ width: '100%', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: '#FFFFFF', background: 'var(--kore-gradient)', border: 'none', padding: '14px 22px', borderRadius: '8px', cursor: status === 'redirecting' ? 'default' : 'pointer', opacity: status === 'redirecting' ? 0.7 : 1 }}
              >
                {status === 'redirecting' ? 'Opening secure payment…' : `Read Behind the Field · ${EBOOK.price}`}
              </button>
            </div>

            {errorMsg && <div role="alert" className="eb-err-desktop" style={{ fontSize: '13px', color: 'var(--kore-orange-text)' }}>{errorMsg}</div>}
            <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: 0 }}>No email after 15 minutes? See <Link to="/education/faq#missing-email" target="_blank" rel="noopener" style={{ color: 'var(--kore-orange-text)', textDecoration: 'underline' }}>getting your reading link</Link>.</p>
          </form>
        </div>
      </div>
      </div>
    </>
  );
}
