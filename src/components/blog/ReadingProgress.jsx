import { useEffect, useRef } from 'react';

// Thin reading-progress line under the masthead. Decorative: aria-hidden,
// no pointer events, paused while the tab is hidden.
export default function ReadingProgress({ targetRef }) {
  const bar = useRef(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = targetRef?.current || document.querySelector('article');
      if (!el || !bar.current || document.hidden) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [targetRef]);
  return <div className="ar-progress" aria-hidden="true"><span ref={bar} /></div>;
}
