import PageMeta from '../components/PageMeta.jsx';
import { XmasHero, AdventCalendar } from '../components/Xmas.jsx';

export default function Christmas() {
  return (
    <>
      <PageMeta
        title="Christmas at KORE 360: flat 50% off a Clarity Call"
        description="Find your way into sport this Christmas: a 30-minute Clarity Call with Krish Lalwani at flat 50% off (₹1,999 → ₹999) until 31 December, plus 24 days of sports-career tips."
        path="/christmas"
      />
      <XmasHero />
      <AdventCalendar />
    </>
  );
}
