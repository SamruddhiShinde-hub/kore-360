import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../lib/motion.js';

// Restrained one-time snowfall, confined to its parent panel: 6–10 small
// warm-white flakes on desktop, up to 4 on phones, ~3.5 s, played once when
// the panel first scrolls into view. Off with reduced motion, decorative only
// (aria-hidden, pointer-events: none), and nothing runs offscreen.
export default function Snowfall({ desktop = 8, mobile = 4 }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [play, setPlay] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (reduced || done) return undefined;
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !document.hidden) { setPlay(true); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, done]);

  useEffect(() => {
    if (!play) return undefined;
    const t = setTimeout(() => { setPlay(false); setDone(true); }, 3600);
    return () => clearTimeout(t);
  }, [play]);

  if (reduced) return null;
  const n = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches ? mobile : desktop;
  return (
    <span ref={ref} className="snow" aria-hidden="true">
      {play && Array.from({ length: n }).map((_, i) => (
        <i key={i} style={{ left: `${8 + ((i * 83) % 84)}%`, animationDelay: `${(i % 4) * 0.35}s`, '--drift': `${(i % 2 ? 1 : -1) * (6 + (i % 3) * 4)}px`, '--size': `${3 + (i % 3)}px` }} />
      ))}
    </span>
  );
}
