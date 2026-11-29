import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/motion.js';

// ============================================================
//  Clarity Call hero: Christmas sky.
//  - Snow drifting down (canvas).
//  - Santa's sleigh pulled by two reindeer (Rudolph leads, glowing nose)
//    zig-zags across in swooping waves, tilting into each climb and dive,
//    leaving a trail of gold/white stardust. Alternates direction each pass.
//  - Reindeer gallop, Santa waves, bells swing (CSS on the SVG parts).
//  Decorative only: aria-hidden, no pointer events, paused when the tab is
//  hidden, and switched off entirely with prefers-reduced-motion.
// ============================================================

function Reindeer({ x, rudolph = false }) {
  return (
    <g transform={`translate(${x} 0)`}>
    <g className="rd">
      {/* back legs */}
      <g className="rd-leg rd-leg--back">
        <path d="M18 66 L10 88 L14 89 L24 70Z" fill="#6b4220" />
        <path d="M26 66 L24 90 L28 90 L32 68Z" fill="#7a4b25" />
      </g>
      {/* front legs */}
      <g className="rd-leg rd-leg--front">
        <path d="M58 64 L66 86 L70 85 L64 62Z" fill="#6b4220" />
        <path d="M66 62 L80 80 L83 78 L71 60Z" fill="#7a4b25" />
      </g>
      {/* tail */}
      <path d="M10 54 q-8 -4 -10 2 q6 2 10 -2z" fill="#f5e6c8" />
      {/* body */}
      <ellipse cx="40" cy="58" rx="32" ry="13" fill="#8b5a2b" />
      <ellipse cx="42" cy="64" rx="22" ry="6" fill="#c89a5f" />
      {/* harness + bells */}
      <path d="M58 48 q4 12 0 22" stroke="#c8102e" strokeWidth="5" fill="none" strokeLinecap="round" />
      <g className="rd-bell"><circle cx="60" cy="72" r="3.4" fill="#ffd34d" /><circle cx="60" cy="73" r="1" fill="#a07800" /></g>
      <path d="M12 52 h50" stroke="#c8102e" strokeWidth="3" />
      {/* neck + head */}
      <path d="M62 52 C 70 40, 74 32, 80 28 L 88 32 C 82 38, 76 48, 72 58Z" fill="#8b5a2b" />
      <path d="M78 24 C 86 20, 96 24, 100 30 C 98 34, 90 36, 84 34 C 80 32, 77 28, 78 24Z" fill="#8b5a2b" />
      <circle cx="88" cy="26" r="1.8" fill="#1b1b1b" />
      <path d="M80 22 l-4 -6 l6 3z" fill="#6b4220" />
      {/* antlers */}
      <path d="M82 22 C 80 12, 74 6, 70 2 M76 10 l-8 -2 M79 14 l-6 4 M86 21 C 88 10, 94 4, 99 1 M92 8 l7 -3 M89 13 l7 2" stroke="#ead7ae" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {/* nose */}
      {rudolph ? (
        <g className="rd-nose"><circle cx="101" cy="30" r="7" fill="#ff3b3b" opacity="0.35" /><circle cx="101" cy="30" r="4" fill="#ff2a2a" /><circle cx="99.6" cy="28.6" r="1.2" fill="#fff" opacity="0.8" /></g>
      ) : (
        <circle cx="100" cy="30" r="3" fill="#3a2414" />
      )}
    </g>
    </g>
  );
}

function SleighArt() {
  return (
    <svg viewBox="0 0 470 110" width="470" height="110" focusable="false" className="ss-art">
      <defs>
        <linearGradient id="ss-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff4b4b" /><stop offset="1" stopColor="#a50d24" />
        </linearGradient>
        <linearGradient id="ss-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffe28a" /><stop offset="1" stopColor="#d79b1c" />
        </linearGradient>
      </defs>

      {/* reins: sleigh → reindeer */}
      <path d="M150 52 C 200 40, 250 46, 300 50 C 330 52, 350 50, 372 50" stroke="#ffd34d" strokeWidth="1.6" fill="none" opacity="0.9" />

      {/* gift sack */}
      <path d="M22 54 C 14 30, 30 14, 46 18 C 60 20, 66 34, 62 54Z" fill="#7b4b2a" />
      <path d="M30 22 q12 -10 22 -2" stroke="#5b3519" strokeWidth="3" fill="none" />
      <rect x="28" y="10" width="14" height="14" rx="2" fill="#2e9e5b" transform="rotate(-12 35 17)" />
      <path d="M35 8 v18 M27 17 h16" stroke="#ffd34d" strokeWidth="2" transform="rotate(-12 35 17)" />
      <rect x="46" y="14" width="11" height="11" rx="2" fill="#3a7bd5" transform="rotate(10 51 19)" />
      <path d="M51 12 v14 M45 19 h12" stroke="#ff4b4b" strokeWidth="1.8" transform="rotate(10 51 19)" />

      {/* Santa */}
      <g className="sa">
        <path d="M70 56 C 70 36, 82 28, 96 28 C 110 28, 120 38, 118 56Z" fill="url(#ss-red)" />
        <path d="M92 30 v26" stroke="#fff" strokeWidth="5" />
        <rect x="70" y="44" width="48" height="5" fill="#1b1b1b" />
        <rect x="90" y="43" width="8" height="7" rx="1" fill="url(#ss-gold)" />
        {/* waving arm */}
        <g className="sa-arm">
          <path d="M112 40 C 122 34, 128 26, 130 18" stroke="url(#ss-red)" strokeWidth="9" fill="none" strokeLinecap="round" />
          <circle cx="130" cy="16" r="5.5" fill="#f2f2f2" />
        </g>
        {/* head */}
        <circle cx="96" cy="20" r="10" fill="#f3c9a6" />
        <path d="M84 20 C 84 34, 108 34, 108 20 C 104 26, 88 26, 84 20Z" fill="#fff" />
        <path d="M90 23 q6 3 12 0" stroke="#e8e8e8" strokeWidth="2" fill="none" />
        <circle cx="100" cy="18" r="1.4" fill="#1b1b1b" />
        <circle cx="104" cy="21" r="2" fill="#ff8f8f" opacity="0.7" />
        {/* hat */}
        <path d="M84 14 C 86 0, 104 -2, 108 8 C 112 4, 118 6, 120 12 L 108 13Z" fill="url(#ss-red)" />
        <rect x="83" y="11" width="26" height="5" rx="2.5" fill="#fff" />
        <circle cx="121" cy="12" r="4" fill="#fff" className="sa-pom" />
      </g>

      {/* sleigh body */}
      <path d="M10 52 H 148 C 160 52, 164 44, 168 36 C 170 32, 176 32, 176 38 C 176 56, 160 72, 140 72 H 26 C 16 72, 10 64, 10 52Z" fill="url(#ss-red)" />
      <path d="M14 56 H 146" stroke="url(#ss-gold)" strokeWidth="3" />
      <path d="M40 62 q10 -6 20 0 q10 6 20 0 q10 -6 20 0 q10 6 20 0" stroke="url(#ss-gold)" strokeWidth="2" fill="none" />
      {/* runner */}
      <path d="M18 84 H 150 C 166 84, 176 76, 178 66 C 179 60, 186 60, 185 67 C 183 82, 168 92, 150 92 H 18" stroke="url(#ss-gold)" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M40 72 v14 M120 72 v14" stroke="url(#ss-gold)" strokeWidth="3" />

      {/* reindeer: Rudolph leads */}
      <Reindeer x={250} />
      <Reindeer x={362} rudolph />
    </svg>
  );
}

const PASS_MS = 9000;   // time to cross
const REST_MS = 3500;   // gap between passes

export default function SantaSky() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const sleighRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return undefined;
    const canvas = canvasRef.current;
    const sleigh = sleighRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !sleigh || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0; let h = 0; let raf = 0;
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const small = () => w < 700;
    const flakes = Array.from({ length: small() ? 45 : 90 }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.2,
      vy: 0.35 + Math.random() * 0.8, phase: Math.random() * Math.PI * 2, a: 0.4 + Math.random() * 0.5,
    }));
    const dust = [];
    const COLORS = ['255,224,138', '255,255,255', '255,200,90', '255,240,200'];

    let start = performance.now();
    let pass = 0;
    let lastX = null; let lastY = null;

    const drawStar = (x, y, r, a, c) => {
      ctx.fillStyle = `rgba(${c},${a})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i;
        const rr = i % 2 ? r * 0.38 : r;
        ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
      }
      ctx.closePath(); ctx.fill();
    };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) { start = now - ((now - start) % (PASS_MS + REST_MS)); return; }
      ctx.clearRect(0, 0, w, h);

      // snow
      for (const f of flakes) {
        f.y += f.vy; f.phase += 0.01; f.x += Math.sin(f.phase) * 0.4;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.a})`; ctx.fill();
      }

      // flight
      const elapsed = now - start;
      if (elapsed > PASS_MS + REST_MS) { start = now; pass += 1; lastX = null; }
      const t = Math.min(1, elapsed / PASS_MS);
      const flying = elapsed <= PASS_MS;
      const sw = sleigh.offsetWidth || 470;
      const sh = sleigh.offsetHeight || 110;
      const dir = pass % 2 === 0 ? 1 : -1;               // alternate direction
      const ease = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2; // ease in/out
      const travel = w + sw * 1.2;
      const px = dir === 1 ? -sw * 0.6 + ease * travel : w + sw * 0.6 - ease * travel;
      // zig-zag: 3 swoops, amplitude scaled to the hero, plus a little flutter
      // Upper sky band: the heading now sits at the bottom of the photo.
      const band = h * (small() ? 0.11 : 0.14);
      const mid = h * (small() ? 0.38 : 0.36);
      const py = mid + Math.sin(t * Math.PI * 6) * band + Math.sin(t * Math.PI * 22) * 4;
      let angle = 0;
      if (lastX !== null && flying) {
        const dx = (px - lastX) * dir; const dy = py - lastY;
        angle = Math.max(-28, Math.min(28, (Math.atan2(dy, Math.max(dx, 0.001)) * 180) / Math.PI));
      }
      lastX = px; lastY = py;
      const opacity = !flying ? 0 : t < 0.04 ? t / 0.04 : t > 0.96 ? (1 - t) / 0.04 : 1;
      sleigh.style.opacity = String(opacity);
      sleigh.style.transform = `translate(${px - sw / 2}px, ${py - sh / 2}px) rotate(${angle * dir}deg) scaleX(${dir})`;

      // stardust from the back of the sleigh
      if (flying && opacity > 0.5) {
        const tailX = px - dir * sw * 0.48;
        for (let i = 0; i < (small() ? 2 : 4); i++) {
          dust.push({ x: tailX + (Math.random() - 0.5) * 10, y: py + sh * 0.18 + (Math.random() - 0.5) * 14, vx: -dir * (0.4 + Math.random() * 1.2), vy: 0.2 + Math.random() * 0.8, r: 1.5 + Math.random() * 3.5, life: 1, c: COLORS[(Math.random() * COLORS.length) | 0] });
        }
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.x += d.vx; d.y += d.vy; d.life -= 0.012; d.vy += 0.01;
        if (d.life <= 0) { dust.splice(i, 1); continue; }
        drawStar(d.x, d.y, d.r * d.life + 0.5, d.life * 0.9, d.c);
      }
    };
    raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [reduced]);

  if (reduced) return null;
  return (
    <div ref={wrapRef} className="ss-sky" aria-hidden="true">
      <canvas ref={canvasRef} className="ss-snow" />
      <div ref={sleighRef} className="ss-sleigh"><SleighArt /></div>
    </div>
  );
}
