import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import LegalPageLayout from '../../components/LegalPageLayout.jsx';
import EventEnquiryModal from '../../components/EventEnquiryModal.jsx';
import { openConnectPopup } from '../../components/ConnectPopup.jsx';
import { BUSINESS, OPERATIONS } from '../../legal/config.js';
import { track } from '../../lib/analytics.js';
import { EVENT_ENQUIRY_OPTIONS } from '../../data.js';
import { findProject } from '../../workContent.js';

const mailto = (subject) => `mailto:${BUSINESS.supportEmail}?subject=${encodeURIComponent(subject)}`;

/* ============================================================ CONTACT */
// /contact?service=Corporate%20Events or /contact?project=<slug> carries the
// context into the event form (service pre-ticked, project noted).
export function Contact() {
  const [params] = useSearchParams();
  const service = EVENT_ENQUIRY_OPTIONS.services.includes(params.get('service')) ? params.get('service') : undefined;
  const project = findProject(params.get('project') || '');
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const openEnquiry = () => {
    setEnquiryOpen(true);
    track('event_enquiry_opened', { lead_type: 'event', service: service || '', source: 'contact' });
  };
  const context = [service, project?.title && `similar to ${project.title}`].filter(Boolean).join(', ');

  const paths = [
    {
      id: 'events', title: 'Event enquiries', primary: true,
      desc: context ? `Décor, corporate events, sports leagues, brand activations and partnerships. You're enquiring about: ${context}.` : 'Décor and venue styling, corporate events, sports leagues, brand activations and partnerships.',
      action: <button type="button" className="hx-btn hx-btn--primary" onClick={openEnquiry} aria-haspopup="dialog">Tell us about your event</button>,
    },
    {
      id: 'education-presale', title: 'Questions before buying',
      desc: 'Not sure whether the e-book or a Clarity Call fits you? Ask before you pay.',
      action: <Link className="hx-btn hx-btn--ghost-dark" to="/education">Compare the options</Link>,
      extra: <p className="lg-card-extra">Or message us on WhatsApp: <a href={BUSINESS.phoneTel}>{BUSINESS.phone}</a></p>,
    },
    {
      id: 'education', title: 'Help with an existing order',
      desc: 'E-book access, a missing calendar invite, rescheduling or a payment problem. Include the email you used at checkout and your payment reference.',
      action: <a className="hx-btn hx-btn--ghost-dark" href={mailto('Education support')}>Email education support</a>,
      extra: <p className="lg-card-extra">Quick answers: <Link to="/education/faq#missing-email">reading link</Link> · <Link to="/education/faq#missing-invite">calendar invite</Link> · <Link to="/education/faq#rescheduling">rescheduling</Link> · <Link to="/education/faq#payment-problems">payments</Link></p>,
    },
    {
      id: 'talent', title: 'Talent applications',
      desc: 'Internships, jobs and live recruitment drives with partner brands.',
      action: <Link className="hx-btn hx-btn--ghost-dark" to="/talent">Go to Talent</Link>,
    },
  ];

  return (
    <LegalPageLayout
      title="Contact & Support" eyebrow="SUPPORT" path="/contact" isPolicy={false} showToc={false}
      description="Contact KORE 360 for event enquiries, education support, privacy requests and grievances."
      intro="Pick the route that fits your question so it reaches the right place."
    >
      <div className="lg-cards">
        {paths.map((p) => (
          <section key={p.id} className={`lg-card${p.primary ? ' lg-card--primary' : ''}`} aria-labelledby={`ct-${p.id}`}>
            <h2 id={`ct-${p.id}`}>{p.title}</h2>
            <p>{p.desc}</p>
            {p.action}
            {p.extra}
          </section>
        ))}
      </div>

      <section className="lg-section" aria-labelledby="ct-details">
        <h2 id="ct-details">Contact details</h2>
        <ul className="lg-plain">
          <li><strong>{BUSINESS.legalName || BUSINESS.brandName}</strong>{BUSINESS.legalName && ` (${BUSINESS.brandName})`}</li>
          <li>Email: <a href={`mailto:${BUSINESS.supportEmail}`}>{BUSINESS.supportEmail}</a></li>
          <li>Phone / WhatsApp: <a href={BUSINESS.phoneTel}>{BUSINESS.phone}</a></li>
          {BUSINESS.supportHours && <li>Support hours: {BUSINESS.supportHours}</li>}
          {(BUSINESS.supportAddress || BUSINESS.registeredAddress) && <li>Address: {BUSINESS.supportAddress || BUSINESS.registeredAddress}</li>}
          {BUSINESS.gstin && <li>GSTIN: {BUSINESS.gstin}</li>}
        </ul>
        <p>Prefer a quick chat? <button type="button" className="lg-linkbtn" onClick={openConnectPopup}>Leave your WhatsApp number</button> and we'll get back to you. Payments are processed by {OPERATIONS.paymentGateway}; for education orders, see the <Link to="/education/faq">Education FAQs</Link> first — the answer may already be there.</p>
      </section>

      <EventEnquiryModal open={enquiryOpen} onClose={() => setEnquiryOpen(false)} initialService={service} initialProject={project ? `Similar to: ${project.title}` : undefined} />
    </LegalPageLayout>
  );
}

/* ============================================================ EDUCATION FAQ */
const FAQ_GROUPS = [
  { id: 'ebook', label: 'E-book access' },
  { id: 'booking', label: 'Booking & rescheduling' },
  { id: 'webinar', label: 'Webinar' },
  { id: 'careers', label: 'Careers & what to expect' },
  { id: 'payments', label: 'Payments & support' },
];
const FAQS = [
  { group: 'careers', q: 'What is KORE 360 Education?', a: <>The education side of KORE 360. It shares practical knowledge of the sports and events industry through e-books, paid 1:1 career-guidance calls, webinars and learning resources. See the <Link to="/education">Education overview</Link>.</> },
  { group: 'ebook', q: 'What will I receive after buying the e-book?', a: <>An email containing a personal link to read <em>Behind the Field</em> in your browser. The e-book is {OPERATIONS.ebookFormat}.</> },
  { id: 'ebook-access', group: 'ebook', q: 'How do I access my e-book?', a: <>Open the link in the email we send after your payment is confirmed. It works in any modern browser without an app. You can use the same link to come back to the e-book later. The link is personal to you, so please don't share it. More in the <Link to="/digital-delivery-policy">Digital Product Delivery Policy</Link>.</> },
  { id: 'missing-email', group: 'ebook', q: "What if I don't receive the access email?", a: <>Check your spam and promotions folders and the inbox you used at checkout. If it's still missing, email <a href={mailto('E-book access')}>{BUSINESS.supportEmail}</a> with your name, checkout email and payment reference, and we'll re-send it.</> },
  { id: 'clarity-call', group: 'booking', q: 'What happens during a 1:1 Clarity Call?', a: <>A 30-minute video call on Google Meet at the time you booked. You talk through your background, the roles that fit it, and what to do first. Once payment is confirmed, you get a Google Calendar invitation with the Meet link.</> },
  { id: 'missing-invite', group: 'booking', q: "I paid but haven't received my calendar invite", a: <>Invites usually arrive within a few minutes of payment. Check spam, and the inbox you used at checkout. If it hasn't arrived after 15 minutes, email <a href={mailto('Missing Clarity Call invite')}>{BUSINESS.supportEmail}</a> with your name, checkout email and payment reference. Your payment and time are recorded either way.</> },
  { id: 'payment-problems', group: 'payments', q: 'My payment failed, or I was charged twice', a: <>If a payment fails on Razorpay, the booking isn't made and you can try again. For a double charge, or money taken without a confirmation, email <a href={mailto('Payment problem')}>{BUSINESS.supportEmail}</a> with the payment reference. See <Link to="/refund-policy#payments">Payment problems</Link> in the Cancellation &amp; Refund Policy.</> },
  { group: 'careers', q: 'Does a consultation guarantee a sports-industry job?', a: <>No. Our e-books, calls and webinars give you guidance and industry knowledge. They don't guarantee a job, internship, admission or placement. See our <Link to="/terms-and-conditions#education-disclaimer">Terms</Link> and <Link to="/disclaimer">Disclaimer</Link>.</> },
  { id: 'rescheduling', group: 'booking', q: 'Can I reschedule my consultation?', a: <>Contact us as early as you can before the session at <a href={mailto('Reschedule request')}>{BUSINESS.supportEmail}</a> and we'll do our best to find another slot. See the <Link to="/refund-policy#sessions">Cancellation &amp; Refund Policy</Link>.</> },
  { group: 'booking', q: 'What happens if KORE 360 cancels a session?', a: <>You can choose a new slot or a refund for that session. See the <Link to="/refund-policy#sessions">Cancellation &amp; Refund Policy</Link>.</> },
  { group: 'webinar', q: 'Will webinars be recorded?', a: <>Unless the webinar page says a recording is included, webinars are live-only and a recording isn't guaranteed.</> },
  { group: 'payments', q: 'How do I contact support?', a: <>Email <a href={mailto('Education support')}>{BUSINESS.supportEmail}</a>, or see <Link to="/contact">Contact &amp; Support</Link> for all the options.</> },
  { group: 'payments', q: 'What is the refund policy?', a: <>It depends on the product. The <Link to="/refund-policy">Cancellation &amp; Refund Policy</Link> covers e-books, sessions, webinars, courses and payment problems separately.</> },
  { group: 'careers', q: 'Does KORE 360 directly hire candidates for listed opportunities?', a: <>Not usually. Many opportunities we share come from other organisations, and those organisations decide who is hired. If KORE 360 is the recruiter for a role, we'll say so clearly. See the <Link to="/disclaimer#jobs">Disclaimer</Link>.</> },
];

export function EducationFaq() {
  // /education/faq#rescheduling etc. (linked from checkout) opens that answer.
  const [open, setOpen] = useState(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.slice(1) : '';
    const i = FAQS.findIndex((f) => f.id && f.id === hash);
    return i >= 0 ? i : 0;
  });
  return (
    <LegalPageLayout
      title="Education FAQs" eyebrow="HELP" path="/education/faq" isPolicy={false} showToc={false}
      description="Answers about KORE 360 e-book access, 1:1 Clarity Calls, webinars, rescheduling, refunds and support."
    >
      <nav className="lg-faq-groups" aria-label="FAQ topics">
        {FAQ_GROUPS.map((g) => <a key={g.id} href={`#faq-${g.id}`}>{g.label}</a>)}
      </nav>
      {FAQ_GROUPS.map((g) => (
      <section key={g.id} id={`faq-${g.id}`} className="lg-faq-group" aria-labelledby={`faq-${g.id}-h`}>
      <h2 id={`faq-${g.id}-h`} className="lg-faq-group-title">{g.label}</h2>
      <div className="lg-faq">
        {FAQS.map((f, i) => {
          if (f.group !== g.id) return null;
          const isOpen = open === i;
          return (
            <div key={f.q} className="lg-faq-item" id={f.id} style={{ scrollMarginTop: '120px' }}>
              <h2 className="lg-faq-q">
                <button type="button" aria-expanded={isOpen} aria-controls={`faq-a-${i}`} id={`faq-q-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                  <span>{f.q}</span><span aria-hidden="true" className="lg-faq-icon">{isOpen ? '−' : '+'}</span>
                </button>
              </h2>
              <div id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`} hidden={!isOpen} className="lg-faq-a"><p>{f.a}</p></div>
            </div>
          );
        })}
      </div>
      </section>
      ))}
    </LegalPageLayout>
  );
}
