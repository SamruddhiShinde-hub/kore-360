import PageMeta from '../components/PageMeta.jsx';
import { XmasPromo } from '../components/Xmas.jsx';

export default function Christmas() {
  return (
    <>
      <PageMeta
        title="Christmas Advent Calendar: flat 50% off with XMAS500"
        description="Open a new sports-career tip every day, 1 to 24 December, and get a flat 50% off a 1:1 Clarity Call with Krish Lalwani (₹1,999 → ₹999) with code XMAS500."
        path="/christmas"
      />
      <div className="xm-page-hero">
        <XmasPromo source="christmas_page" headingId="xm-page-title" as="h1" />
      </div>
    </>
  );
}
