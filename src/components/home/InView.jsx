import { useEffect, useRef, useState } from 'react';

// Adds `is-in` once the element scrolls into view (once). Children marked
// `.h3-stagger` animate in with a per-item delay from their `--i` variable —
// see home.css. Content is never hidden without JS-driven motion allowed:
// the hidden start state only applies under `.h3-motion`.
export default function InView({ as: Tag = 'div', className = '', threshold = 0.15, children, ...rest }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) { setInView(true); return undefined; }
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); obs.disconnect(); }
    }, { threshold, rootMargin: '0px 0px -8% 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return <Tag ref={ref} className={`${className} ${inView ? 'is-in' : ''}`.trim()} {...rest}>{children}</Tag>;
}
