import PageMeta from '../components/PageMeta.jsx';
import { XmasHero, AdventCalendar } from '../components/Xmas.jsx';

export default function Christmas() {
  return (
    <>
      <PageMeta
        title="Christmas at KORE 360: ₹999 Clarity Call with XMAS500"
        description="Which role in sport is right for you? Spend 30 minutes with Krish Lalwani. ₹999 with code XMAS500 (regular ₹1,999), entered at checkout until 31 December, plus 24 days of sports-career tips."
        path="/christmas"
      />
      <XmasHero />
      <AdventCalendar />
    </>
  );
}
