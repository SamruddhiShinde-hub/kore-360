import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/motion.js';

// Christmas sky for the Clarity Call hero: gentle falling snow plus Santa on
// his sleigh with two reindeer gliding across. Decorative only (aria-hidden,
// no pointer events), paused while the tab is hidden, off with reduced motion.
function Sleigh() {
  return (
    <svg viewBox="0 0 260 80" width="260" height="80" focusable="false">
      <g fill="#FFF7EA">
        {/* reindeer 1 */}
        <path d="M14 44c8-3 16-3 24 0l5-7 2 1-3 7 4 4-3 8h-3l2-7-5-3c-7 3-15 3-22 0l-4 8h-3l4-9-6-3 2-3 9 4z" />
        <path d="M40 36l4-10m-2 4l7-4m-8 2l-4-7" stroke="#FFF7EA" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* reindeer 2 */}
        <path d="M66 41c8-3 16-3 24 0l5-7 2 1-3 7 4 4-3 8h-3l2-7-5-3c-7 3-15 3-22 0l-4 8h-3l4-9-6-3 2-3 9 4z" />
        <path d="M92 33l4-10m-2 4l7-4m-8 2l-4-7" stroke="#FFF7EA" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="96" cy="33" r="2.2" fill="#ff4d4d" />
        {/* reins */}
        <path d="M44 42 C 90 38, 130 44, 168 46" stroke="#FFF7EA" strokeWidth="1.2" fill="none" opacity="0.8" />
        {/* sleigh */}
        <path d="M156 40h64c8 0 13 5 13 11v4h-74l-8-10z" fill="#d7263d" />
        <path d="M148 60h86c5 0 8-3 9-6l3 1c-1 6-5 9-11 9h-87z" />
        {/* Santa */}
        <path d="M184 40c1-8 6-12 10-12s9 4 10 12z" fill="#d7263d" />
        <circle cx="194" cy="24" r="7" fill="#f3c9a6" />
        <path d="M187 27c2 6 12 6 14 0c-1 5-3 8-7 8s-6-3-7-8z" />
        <path d="M186 22c2-8 14-9 17-1l-3 1c-3-4-9-4-11 1z" fill="#d7263d" />
        <circle cx="205" cy="17" r="2.6" />
      </g>
    </svg>
  );
}

export default function SantaSky() {
  const canvasRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0; let h = 0; let raf = 0;
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const count = w < 600 ? 40 : 80;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.2,
      vy: 0.35 + Math.random() * 0.8, phase: Math.random() * Math.PI * 2, a: 0.4 + Math.random() * 0.5,
    }));
    const tick = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (const f of flakes) {
          f.y += f.vy; f.phase += 0.01; f.x += Math.sin(f.phase) * 0.4;
          if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${f.a})`; ctx.fill();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [reduced]);

  if (reduced) return null;
  return (
    <div className="ss-sky" aria-hidden="true">
      <canvas ref={canvasRef} className="ss-snow" />
      <div className="ss-sleigh"><Sleigh /></div>
    </div>
  );
}
