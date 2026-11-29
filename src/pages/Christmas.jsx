import PageMeta from '../components/PageMeta.jsx';
import { XmasPromo } from '../components/Xmas.jsx';

export default function Christmas() {
  return (
    <>
      <PageMeta
        title="Christmas Advent Calendar: ₹500 off with XMAS500"
        description="Open a new sports-career tip every day, 1 to 24 December, and get ₹500 off a 1:1 Clarity Call with Krish Lalwani using code XMAS500."
        path="/christmas"
      />
      <div className="xm-page-hero" style={{ background: '#07020A' }}>
        <XmasPromo source="christmas_page" headingId="xm-page-title" />
      </div>
    </>
  );
}
