import { useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Legacy /management → /events, keeping any #anchor (e.g. #league-management).
function ToEvents() {
  const { hash } = useLocation();
  return <Navigate to={`/events${hash}`} replace />;
}
import { ACCENT } from './data.js';
import Nav from './components/Nav.jsx';
import Footer from './components/Footer.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import SmoothScroll from './components/SmoothScroll.jsx';
import FloatingActions from './components/FloatingActions.jsx';
import ConnectPopup from './components/ConnectPopup.jsx';
import CookieConsent from './components/CookieConsent.jsx';
import GlobalEnquiry from './components/GlobalEnquiry.jsx';
import { trackPageView, captureFbclid } from './lib/metaPixel.js';
import Home from './pages/Home.jsx';

const About = lazy(() => import('./pages/About.jsx'));
const Education = lazy(() => import('./pages/Education.jsx'));
const Events = lazy(() => import('./pages/Events.jsx'));
const Talent = lazy(() => import('./pages/Talent.jsx'));
const Work = lazy(() => import('./pages/Work.jsx'));
const Project = lazy(() => import('./pages/Project.jsx'));
const BookingConfirmed = lazy(() => import('./pages/BookingConfirmed.jsx'));
const LiveWebinar = lazy(() => import('./pages/LiveWebinar.jsx'));
const ClarityCall = lazy(() => import('./pages/ClarityCall.jsx'));
const Ebook = lazy(() => import('./pages/Ebook.jsx'));
const EbookReader = lazy(() => import('./pages/EbookReader.jsx'));
const Blog = lazy(() => import('./pages/Blog.jsx'));
const Christmas = lazy(() => import('./pages/Christmas.jsx'));
const CollegeGuidanceThankYou = lazy(() => import('./pages/CollegeGuidanceThankYou.jsx'));
const legal = (name) => lazy(() => import('./pages/legal/Policies.jsx').then((m) => ({ default: m[name] })));
const support = (name) => lazy(() => import('./pages/legal/Support.jsx').then((m) => ({ default: m[name] })));
const PrivacyPolicy = legal('PrivacyPolicy');
const Terms = legal('Terms');
const RefundPolicy = legal('RefundPolicy');
const DeliveryPolicy = legal('DeliveryPolicy');
const CookiePolicy = legal('CookiePolicy');
const Disclaimer = legal('Disclaimer');
const Grievance = legal('Grievance');
const Contact = support('Contact');
const EducationFaq = support('EducationFaq');
const WhatHappensOnMatchDay = lazy(() => import('./pages/blog/WhatHappensOnMatchDay.jsx'));
const EventBudgetPlanning = lazy(() => import('./pages/blog/EventBudgetPlanning.jsx'));
const FiveThingsIWishIKnew = lazy(() => import('./pages/blog/FiveThingsIWishIKnew.jsx'));
const SportsManagementInternshipsIndia = lazy(() => import('./pages/blog/SportsManagementInternshipsIndia.jsx'));
const Article = lazy(() => import('./pages/blog/Article.jsx'));

export default function App() {
  const { pathname, search } = useLocation();

  // Meta Pixel PageView: first load and every client-side navigation
  // (deduplicated inside trackPageView; no-op without marketing consent).
  useEffect(() => { captureFbclid(); }, []);
  useEffect(() => { trackPageView(pathname + search); }, [pathname, search]);
  // The protected reader is a distraction-free, full-screen surface —
  // the marketing nav/footer/popups would just sit on top of the watermark
  // overlay and controls.
  const isEbookReader = pathname === '/education/ebook/read';
  // The college-guidance thank-you is a standalone note from Krish — the
  // visitor is done, so no nav, footer, floating CTAs or popups.
  const isStandalone = isEbookReader || pathname.replace(/\/+$/, '') === '/education/college-guidance/thank-you';

  useEffect(() => {
    document.getElementById('root')?.style.setProperty('--accent', ACCENT);
  }, []);

  return (
    <>
      <SmoothScroll />
      <ScrollToTop />
      {!isStandalone && <Nav />}
      <main>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/education" element={<Education />} />
            <Route path="/events" element={<Events />} />
            <Route path="/talent" element={<Talent />} />
            <Route path="/work" element={<Work />} />
            <Route path="/work/:slug" element={<Project />} />
            <Route path="/portfolio" element={<Navigate to="/work" replace />} />
            <Route path="/management" element={<ToEvents />} />
            <Route path="/league-management" element={<Navigate to="/events#league-management" replace />} />
            <Route path="/booking-confirmed" element={<BookingConfirmed />} />
            <Route path="/education/live-webinar" element={<LiveWebinar />} />
            <Route path="/education/clarity-call" element={<ClarityCall />} />
            <Route path="/education/ebook" element={<Ebook />} />
            <Route path="/education/ebook/read" element={<EbookReader />} />
            <Route path="/education/faq" element={<EducationFaq />} />
            <Route path="/education/college-guidance/thank-you" element={<CollegeGuidanceThankYou />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-and-conditions" element={<Terms />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/digital-delivery-policy" element={<DeliveryPolicy />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/disclaimer" element={<Disclaimer />} />
            <Route path="/grievance-redressal" element={<Grievance />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/education/qa-call" element={<Navigate to="/education" replace />} />
            <Route path="/christmas" element={<Christmas />} />
            <Route path="/advent" element={<Navigate to="/christmas" replace />} />
            <Route path="/blogs" element={<Blog />} />
            <Route path="/blogs/what-happens-on-match-day" element={<WhatHappensOnMatchDay />} />
            <Route path="/blogs/event-budget-planning-where-the-money-goes" element={<EventBudgetPlanning />} />
            <Route path="/blogs/5-things-i-wish-i-knew-before-sports-industry" element={<FiveThingsIWishIKnew />} />
            <Route path="/blogs/sports-management-internships-india" element={<SportsManagementInternshipsIndia />} />
            {/* Data-driven posts (src/pages/blog/articles.js); the explicit routes above win. */}
            <Route path="/blogs/:slug" element={<Article />} />
            {/* Old top-level paths — keep working for anyone with an existing bookmark/shared link.
                /blog(/*) itself 301s at the edge (see vercel.json) before it ever reaches here. */}
            <Route path="/live-webinar" element={<Navigate to="/education/live-webinar" replace />} />
            <Route path="/clarity-call" element={<Navigate to="/education/clarity-call" replace />} />
            <Route path="/ebook" element={<Navigate to="/education/ebook" replace />} />
            <Route path="/qa-call" element={<Navigate to="/education" replace />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </main>
      {!isStandalone && <Footer />}
      {!isStandalone && <FloatingActions />}
      {!isStandalone && <ConnectPopup />}
      {!isStandalone && <GlobalEnquiry />}
      {/* Mounted on every route (incl. the reader, which just hides the
          banner) so Cookie Settings can always reopen preferences. */}
      <CookieConsent hideBanner={isStandalone} />
    </>
  );
}
