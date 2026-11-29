import { useEffect, useRef, useState } from 'react';
import { quote as localQuote, formatINR } from '../../api/_lib/pricing.js';

export { formatINR };

// One quote for every surface. Renders the shared pricing module's answer
// immediately (provisional — client clock), then confirms with the server's
// /api/checkout?action=quote, which is what the payment link is created from. `verified`
// gates any "applied" claim.
export function useQuote(productId, code = '') {
  const [state, setState] = useState(() => ({ quote: localQuote({ productId, code }), verified: false, error: false }));
  const seq = useRef(0);

  useEffect(() => {
    const id = ++seq.current;
    setState((s) => ({ quote: localQuote({ productId, code }), verified: false, error: s.error }));
    const t = setTimeout(() => {
      fetch(`/api/checkout?action=quote&product=${encodeURIComponent(productId)}&code=${encodeURIComponent(code || '')}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => { if (id === seq.current) setState({ quote: d.quote, verified: true, error: false }); })
        .catch(() => { if (id === seq.current) setState((s) => ({ ...s, verified: false, error: true })); });
    }, code ? 350 : 0);
    return () => clearTimeout(t);
  }, [productId, code]);

  return state;
}

export function formatOfferEnd(iso) {
  if (!iso) return '';
  // endsAt is the exclusive boundary (midnight IST) — show the last full day.
  const last = new Date(Date.parse(iso) - 1);
  return last.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
}
