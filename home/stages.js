import { petalPoints } from './petal.js';

const TAU = Math.PI * 2;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs a drawing on a canvas only while it is on screen.
 * `make(stage)` returns { frame(ctx, t, dt), resize?, move?, down?, leave? }. `frame` may return false to rest until touched.
 */
export function runStage(canvas, make) {
  const ctx = canvas.getContext('2d');
  const host = canvas.parentElement;
  const stage = { w: 0, h: 0, fx: 0, fy: 0, still: reduced() };
  let raf = 0, last = 0, visible = false;
  const act = make(stage);
  function loop(now) {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const again = act.frame(ctx, now / 1000, dt);
    if (visible && again !== false) raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (visible && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    const { width, height } = host.getBoundingClientRect();
    if (!width) return;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = width > 1040;
    Object.assign(stage, {
      w: width, h: height, wide,
      fx: wide ? width * (host.dataset.side === 'right' ? 0.29 : 0.7) : width / 2,
      fy: wide ? height / 2 : Math.min(230, height * 0.27),
    });
    act.resize?.();
    wake();
  }
  const point = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const on = { pointermove: (e) => { act.move?.(...point(e)); wake(); }, pointerdown: (e) => { act.down?.(...point(e)); wake(); }, pointerleave: () => act.leave?.(), pointerup: (e) => { if (e.pointerType !== 'mouse') act.leave?.(); }, pointercancel: () => act.leave?.() };
  Object.entries(on).forEach(([k, f]) => host.addEventListener(k, f));
  const ro = new ResizeObserver(resize); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }); io.observe(host);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); act.stop?.(); Object.entries(on).forEach(([k, f]) => host.removeEventListener(k, f)); };
}

/** Earth: layers of clay that smear under a finger, then slowly settle. */
export function earth(s) {
  const tones = ['#7d3d25', '#8e4a2d', '#6a3120', '#a35a37', '#74371f', '#b56f47', '#5f2a1b', '#97502f'];
  let rows = [], cols = 0, prev = null, busy = true;
  function smear(x, y, dx, dy) {
    const R = s.wide ? 120 : 78;
    for (const row of rows) for (const p of row) {
      const ex = p.x + p.dx - x, ey = p.y + p.dy - y, d = ex * ex + ey * ey;
      if (d > R * R * 4) continue;
      const f = Math.exp(-d / (R * R * 0.55));
      p.dx += dx * f * 0.85; p.dy += dy * f * 0.85;
    }
    busy = true;
  }
  return {
    resize() {
      const n = Math.max(16, Math.round(s.h / 34)); cols = Math.ceil(s.w / 11);
      rows = Array.from({ length: n + 5 }, (_, r) => Array.from({ length: cols + 9 }, (_, c) => {
        const x = (c - 4) * 11;
        return { x, y: (r - 2) * (s.h / n) + Math.sin(x / 170 + r * 0.55) * 13 + Math.sin(x / 61 + r * 1.9) * 5, dx: 0, dy: 0 };
      }));
      // Two strokes already in the clay, so it reads as something you can draw in.
      const span = s.wide ? 210 : 120;
      for (let i = 0; i < 46; i++) { const a = i / 46 * TAU * 0.86 - 2.2; smear(s.fx + Math.cos(a) * span * 0.62, s.fy + Math.sin(a) * span * 0.62, -Math.sin(a) * span * 0.085, Math.cos(a) * span * 0.085); }
    },
    move(x, y) { if (prev) { const dx = x - prev[0], dy = y - prev[1], k = Math.min(1, 46 / (Math.hypot(dx, dy) || 1)); smear(x, y, dx * k, dy * k); } prev = [x, y]; },
    down(x, y) { prev = [x, y]; },
    leave() { prev = null; },
    frame(ctx, t, dt) {
      const ease = Math.exp(-dt * 0.035);
      let far = 0;
      for (let r = 0; r < rows.length; r++) {
        ctx.beginPath();
        for (const p of rows[r]) { if (!s.still) { p.dx *= ease; p.dy *= ease; } far = Math.max(far, Math.abs(p.dx), Math.abs(p.dy)); ctx.lineTo(p.x + p.dx, p.y + p.dy); }
        const below = rows[r + 1];
        if (below) for (let c = below.length - 1; c >= 0; c--) ctx.lineTo(below[c].x + below[c].dx, below[c].y + below[c].dy);
        else { ctx.lineTo(s.w + 60, s.h + 60); ctx.lineTo(-60, s.h + 60); }
        ctx.fillStyle = tones[r % tones.length]; ctx.fill(); ctx.strokeStyle = tones[r % tones.length]; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.setLineDash([0, 9]); ctx.lineCap = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(255,226,196,.5)';
      for (let r = 1; r < rows.length; r += 3) { ctx.beginPath(); for (const p of rows[r]) ctx.lineTo(p.x + p.dx, p.y + p.dy + 7); ctx.stroke(); }
      ctx.setLineDash([]);
      const go = busy || (!s.still && far > 1); busy = false; return go;
    },
  };
}

/** Water: painted wave lines that carry real ripples. */
export function water(s) {
  let drops = [], next = 0, lastX = 0, lastY = 0, clock = 0;
  const drop = (x, y, power) => { drops.push({ x, y, at: clock, power }); if (drops.length > 9) drops.shift(); };
  return {
    down: (x, y) => drop(x, y, 1),
    move(x, y) { if (Math.hypot(x - lastX, y - lastY) > 95) { drop(x, y, 0.55); lastX = x; lastY = y; } },
    frame(ctx, t, dt) {
      clock += dt;
      if (!s.still && clock > next) { drop(s.fx + (Math.random() - 0.5) * 60, s.fy + (Math.random() - 0.5) * 60, 1); next = clock + 4.2; }
      if (s.still && !drops.length) { clock = 1.1; drops.push({ x: s.fx, y: s.fy, at: 0, power: 1 }); }
      drops = drops.filter((d) => clock - d.at < 6.5);
      ctx.fillStyle = '#0f6674'; ctx.fillRect(0, 0, s.w, s.h);
      const gap = s.wide ? 19 : 16, step = 7, drift = s.still ? 0 : t * 0.5;
      ctx.lineWidth = 2;
      for (let y0 = -20, r = 0; y0 < s.h + 30; y0 += gap, r++) {
        ctx.beginPath();
        for (let x = -10; x <= s.w + 10; x += step) {
          let y = y0 + Math.sin(x / 26 + (r % 2) * Math.PI + Math.sin(drift + r) * 0.5) * 4, px = x;
          for (const d of drops) {
            const ex = x - d.x, ey = (y0 - d.y) * 1.35, dist = Math.sqrt(ex * ex + ey * ey), age = clock - d.at, off = dist - age * 125;
            if (off > 90 || off < -260) continue;
            const a = Math.sin(off / 15) * 25 * d.power * Math.exp(-(off + 60) * (off + 60) / 9000) * Math.exp(-age * 0.42);
            y += a; px += dist > 1 ? (ex / dist) * a * 0.7 : 0;
          }
          ctx.lineTo(px, y);
        }
        ctx.strokeStyle = r % 4 === 0 ? 'rgba(232,250,247,.8)' : r % 2 ? 'rgba(125,205,205,.6)' : 'rgba(70,165,172,.75)';
        ctx.stroke();
      }
    },
  };
}

/** Air: lines that part around a breath. Four seconds in, six seconds out. */
export function air(s, say) {
  let word = '';
  return {
    frame(ctx, t) {
      const c = t % 10, inhale = c < 4;
      const k = s.still ? 0.7 : inhale ? (1 - Math.cos((c / 4) * Math.PI)) / 2 : (1 + Math.cos(((c - 4) / 6) * Math.PI)) / 2;
      const next = s.still ? 'Breathe in for four, out for six' : inhale ? 'Breathe in' : 'Breathe out';
      if (next !== word) say(word = next);
      const R = (s.wide ? 95 : 66) + k * (s.wide ? 125 : 70);
      ctx.fillStyle = '#d3eadd'; ctx.fillRect(0, 0, s.w, s.h);
      const gap = s.wide ? 17 : 14, wind = s.still ? 0 : t * 0.55;
      ctx.lineWidth = 2;
      for (let y0 = -240, r = 0; y0 < s.h + 240; y0 += gap, r++) {
        ctx.beginPath();
        for (let x = -10; x <= s.w + 10; x += Math.abs(x - s.fx) < 70 ? 2 : 8) {
          const wave = Math.sin(x / 210 - wind + r * 0.13) * 20 + Math.sin(x / 87 - wind * 1.6 + r * 0.2) * 5;
          const y = y0 + wave, ex = x - s.fx, ey = y - s.fy, d = Math.hypot(ex, ey) || 1;
          const out = Math.sqrt(d * d + R * R); // pushes everything outside the circle of the breath
          ctx.lineTo(s.fx + ex * (out / d), s.fy + ey * (out / d));
        }
        ctx.strokeStyle = r % 5 === 0 ? 'rgba(184,61,100,.75)' : 'rgba(47,122,91,.5)';
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(s.fx, s.fy, R - 9, 0, TAU); ctx.fillStyle = '#f1faf4'; ctx.fill();
      ctx.setLineDash([0, 10]); ctx.lineCap = 'round'; ctx.lineWidth = 3.4; ctx.strokeStyle = '#2f7a5b';
      ctx.beginPath(); ctx.arc(s.fx, s.fy, R - 22, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      return !s.still;
    },
  };
}

/** Space: stars that gather into a lotus only when you stop moving. */
export function space(s, say) {
  let stars = [], moved = 0, clock = 0, gather = 0, told = null;
  const stir = () => { moved = clock; };
  addEventListener('scroll', stir, { passive: true });
  return {
    stop: () => removeEventListener('scroll', stir),
    resize() {
      const k = s.wide ? Math.min(1, s.h / 760, s.w / 1250) : Math.min(0.56, s.w / 620);
      const pts = [];
      [[-72, 400], [72, 400], [-37, 440], [37, 440], [0, 460]].forEach(([a, l]) => {
        pts.push(...petalPoints(190 * k, l * k, a, 104), ...petalPoints(120 * k, l * 0.72 * k, a, 44));
      });
      [-54, 54, -18, 18].forEach((a) => pts.push(...petalPoints(110 * k, 170 * k, a, 34)));
      stars = pts.map(([x, y], i) => ({ hx: s.fx + x, hy: s.fy + 205 * k + y, x: Math.random() * s.w, y: Math.random() * s.h, vx: Math.random() - 0.5, vy: Math.random() - 0.5, r: 0.9 + (i % 5) * 0.34, warm: i % 6 === 0 }));
      if (s.still) stars.forEach((p) => { p.x = p.hx; p.y = p.hy; });
    },
    move: stir, down: stir,
    frame(ctx, t, dt) {
      clock += dt;
      const settled = s.still || clock - moved > 1.1;
      gather += ((settled ? 1 : 0) - gather) * (1 - Math.exp(-dt * (settled ? 0.9 : 5)));
      if (told !== settled) say(told = settled);
      ctx.fillStyle = '#1f1d55'; ctx.fillRect(0, 0, s.w, s.h);
      stars.forEach((p, i) => {
        if (!s.still) {
          const pull = 1 - Math.exp(-dt * 2.6 * gather * gather);
          p.x += p.vx * 34 * dt * (1 - gather) + (p.hx - p.x) * pull; p.y += p.vy * 34 * dt * (1 - gather) + (p.hy - p.y) * pull;
          if (!settled) { p.x += p.vx * 190 * dt; p.y += p.vy * 190 * dt; if (p.x < 0 || p.x > s.w) p.vx *= -1; if (p.y < 0 || p.y > s.h) p.vy *= -1; }
        }
        ctx.globalAlpha = 0.62 + 0.38 * Math.sin((s.still ? 0 : t * 1.4) + i);
        ctx.fillStyle = p.warm ? '#f4a9ba' : '#f7ebc6';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      });
      ctx.globalAlpha = 1;
      return !s.still;
    },
  };
}
