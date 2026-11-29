import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import logo from '../assets/Final - white logo-14.png';
import { XmasRibbon } from './Xmas.jsx';
import { openEventEnquiry } from './GlobalEnquiry.jsx';
import { track } from '../lib/analytics.js';

// Compact charcoal masthead: logo, five sections with a visible active
// state, and one contextual action (company pages → "Discuss an event";
// education pages → the relevant product). Mobile: one-level menu with a
// visible close button, focus trap, Escape and scroll lock.
const LINKS = [
  { to: '/events', label: 'Events', match: ['/events', '/management'] },
  { to: '/work', label: 'Our Work', match: ['/work', '/portfolio'] },
  { to: '/education', label: 'Education', match: ['/education', '/christmas'] },
  { to: '/talent', label: 'Talent', match: ['/talent'] },
  { to: '/about', label: 'About', match: ['/about'] },
];

function contextAction(pathname) {
  if (pathname.startsWith('/education/ebook')) return { kind: 'link', to: '/education/ebook#buy', label: 'Get the e-book · ₹99' };
  if (pathname.startsWith('/education') || pathname.startsWith('/christmas') || pathname.startsWith('/blogs/sports') || pathname === '/booking-confirmed') {
    return { kind: 'link', to: '/education/clarity-call#choose-time', label: 'Book a Clarity Call' };
  }
  if (pathname.startsWith('/talent')) return { kind: 'link', to: '/talent#candidates', label: 'Browse openings' };
  return { kind: 'enquiry', label: 'Discuss an event' };
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const menuRef = useRef(null);
  const toggleRef = useRef(null);
  const action = contextAction(pathname);
  const isActive = (l) => l.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menuRef.current?.querySelector('a, button')?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { setOpen(false); toggleRef.current?.focus(); return; }
      if (e.key !== 'Tab') return;
      const f = [...menuRef.current.querySelectorAll('a, button')];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [open]);

  const runAction = () => {
    track('select_content', { content_type: 'cta', item_id: action.kind === 'enquiry' ? 'event_enquiry' : action.to, placement: 'nav' });
    if (action.kind === 'enquiry') openEventEnquiry({ source: 'nav' });
    setOpen(false);
  };

  const ActionEl = ({ className }) => (action.kind === 'enquiry'
    ? <button type="button" className={className} onClick={runAction} aria-haspopup="dialog">{action.label}</button>
    : <Link to={action.to} className={className} onClick={runAction}>{action.label}</Link>);

  return (
    <header className="mh">
      <XmasRibbon />
      <div className="mh-bar">
        <Link to="/" className="mh-logo" aria-label="KORE 360 home">
          <img src={logo} alt="" width="115" height="110" />
        </Link>
        <nav className="mh-links" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={() => `mh-link${isActive(l) ? ' is-active' : ''}`} aria-current={isActive(l) ? 'page' : undefined}>{l.label}</NavLink>
          ))}
        </nav>
        <ActionEl className="mh-cta" />
        <button ref={toggleRef} type="button" className="mh-toggle" aria-expanded={open} aria-controls="mh-menu" onClick={() => setOpen((o) => !o)}>
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></> : <><line x1="3" y1="7" x2="21" y2="7" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="17" x2="21" y2="17" /></>}
          </svg>
        </button>
      </div>

      {open && (
        <div id="mh-menu" ref={menuRef} className="mh-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="mh-close" onClick={() => { setOpen(false); toggleRef.current?.focus(); }}>
            Close <span aria-hidden="true">×</span>
          </button>
          <nav aria-label="Main (mobile)">
            <Link to="/" className={`mh-mlink${pathname === '/' ? ' is-active' : ''}`}>Home</Link>
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} className={`mh-mlink${isActive(l) ? ' is-active' : ''}`} aria-current={isActive(l) ? 'page' : undefined}>{l.label}</Link>
            ))}
            <Link to="/blogs" className={`mh-mlink${pathname.startsWith('/blogs') ? ' is-active' : ''}`}>Blog</Link>
            <Link to="/contact" className={`mh-mlink${pathname === '/contact' ? ' is-active' : ''}`}>Contact</Link>
          </nav>
          <ActionEl className="mh-cta mh-cta--menu" />
        </div>
      )}
    </header>
  );
}
