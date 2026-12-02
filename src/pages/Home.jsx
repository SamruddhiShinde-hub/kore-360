import PageMeta from '../components/PageMeta.jsx';
import HomeHero from '../components/home/HomeHero.jsx';
import ExperienceNumbers from '../components/home/ExperienceNumbers.jsx';
import BrandsGrid from '../components/home/BrandsGrid.jsx';
import Capabilities from '../components/home/Capabilities.jsx';
import FounderSection from '../components/home/FounderSection.jsx';
import HomeTestimonials from '../components/home/HomeTestimonials.jsx';
import StayConnected from '../components/home/StayConnected.jsx';
import { usePrefersReducedMotion } from '../lib/motion.js';
import '../home.css';

// Events-first homepage, in the approved order:
// 01 Hero · 02 Experience in numbers · 03 Brands · 04 What we deliver
// (12 capabilities + drawers + event brief) · 05 Founder · 06 Testimonials ·
// 07 Instagram · then the shared footer (App.jsx).
// Content and approvals: src/homeContent.js.
export default function Home() {
  // Scroll-reveal start states only apply when motion is allowed, so
  // reduced-motion visitors see everything immediately.
  const reduced = usePrefersReducedMotion();
  return (
    <div className={`home h3 ${reduced ? '' : 'h3-motion'}`}>
      <PageMeta
        fullTitle="KORE 360 | Sports, Corporate & Brand Event Management"
        description="From the groundwork to the grand experience: KORE 360 plans and delivers sports leagues, corporate events and brand experiences — planning, production, people and on-ground execution."
        path="/"
      />
      <HomeHero />
      <ExperienceNumbers />
      <BrandsGrid />
      <Capabilities />
      <FounderSection />
      <HomeTestimonials />
      <StayConnected />
    </div>
  );
}
