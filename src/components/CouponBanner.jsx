import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { XMAS_COUPON_CODE, XMAS_COUPON_ENDS } from '../data.js';
import '../xmas50.css';

// Slim site-wide banner for the XMAS50 coupon. The code is applied by typing
// it into the checkout coupon box; this only tells people about it. Hides
// itself once the code expires (end of 31 Dec 2026 IST).
export default function CouponBanner() {
  const [live, setLive] = useState(() => Date.now() < Date.parse(XMAS_COUPON_ENDS));
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setLive(Date.now() < Date.parse(XMAS_COUPON_ENDS)), 60000);
    return () => clearInterval(id);
  }, []);
  if (!live) return null;

  const copy = async () => {
    try { await navigator.clipboard.writeText(XMAS_COUPON_CODE); } catch { /* code is visible anyway */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="cb-bar" role="region" aria-label="Christmas offer">
      <span className="cb-text">
        Christmas offer: use code{' '}
        <button type="button" className="cb-code" onClick={copy} aria-label={`Copy coupon code ${XMAS_COUPON_CODE}`}>
          {XMAS_COUPON_CODE}<span className="cb-copy" aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>{' '}
        at checkout for <strong>₹500 off</strong> a 1:1 Clarity Call. Valid till 31 Dec.
      </span>
      <Link to="/education/clarity-call" className="cb-link">Book now →</Link>
    </div>
  );
}
