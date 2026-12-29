// Strands of light from words to teams. Each keeps its place in the line, so when the answer changes it swings over to the new team.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), bez = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };
export function strands(cv, N) {
  const g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, S = Array.from({ length: N }, (_, i) => ({ u: (i + .5) / N, j: Math.random(), k: Math.random(), v: .16 + Math.random() * .2, t: Math.random(), x: 0, y: 0, ex: 0, ey: 0, a: 0 }));
  let W = 0, H = 0, D = 1, gut = 0, raf = 0, last = 0, on = true;
  const frame = (now) => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; let busy = false; const heads = [];
    for (const s of S) {
      const q = still ? 1 : 1 - Math.exp(-dt * (3.2 + s.k * 5)); s.a += ((s.on ? 1 : 0) - s.a) * q; if (s.a < .02 && !s.on) { s.a = 0; continue; } for (const [c, t] of [['x', 'tx'], ['y', 'ty'], ['ex', 'tex'], ['ey', 'tey']]) { s[c] += (s[t] - s[c]) * q; if (Math.abs(s[t] - s[c]) > .5) busy = true; }
      const dx = s.ex - s.x, sag = (s.j - .5) * W * .024, c1 = gut ? [W * (.03 + .16 * s.u), s.y + Math.max(30, (gut - s.y) * 1.15)] : [s.x + dx * .62, s.y + H * (.02 + s.j * .03)], c2 = gut ? [W * (.01 + .12 * s.u), s.ey] : [s.ex - dx * .34, s.ey + sag];
      g.globalAlpha = s.a * (s.hot ? .3 : .16); g.strokeStyle = s.hot ? '#c9660c' : '#7fb79c'; g.lineWidth = 1; g.beginPath(); g.moveTo(s.x, s.y); g.bezierCurveTo(...c1, ...c2, s.ex, s.ey); g.stroke();
      if (!still) { s.t = (s.t + dt * s.v) % 1.15; if (s.t < 1) heads.push([s, c1, c2]); }
    }
    g.lineWidth = 2; for (const [s, c1, c2] of heads) { const a = Math.max(0, s.t - .035), X = (t) => [bez(s.x, c1[0], c2[0], s.ex, t), bez(s.y, c1[1], c2[1], s.ey, t)]; g.globalAlpha = s.a * Math.sin(Math.PI * s.t) * (s.hot ? 1 : .4); g.strokeStyle = s.hot ? '#ffd08a' : '#d8f5e6'; g.beginPath(); g.moveTo(...X(a)); g.lineTo(...X((a + s.t) / 2)); g.lineTo(...X(s.t)); g.stroke(); }
    return !still || busy;
  };
  const tick = (now) => { raf = 0; if (on && frame(now)) raf = requestAnimationFrame(tick); }, wake = () => { if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  return {
    // spots: where each word is. ends: where each team is. p: how likely each team is. share: how much of a team's light comes from each word.
    set(o, settled = false) {
      const r = cv.getBoundingClientRect(); D = Math.min(devicePixelRatio || 1, 1.5); if (W !== r.width || H !== r.height) { W = r.width; H = r.height; cv.width = W * D; cv.height = H * D; }
      if (!o) { S.forEach((s) => { s.on = 0; }); return wake(); } const { spots, ends, p, share, pick, person } = o, all = pick === person; gut = o.gutter || 0; let k = 0, base = 0;
      for (const s of S) {
        while (k < person && s.u > base + p[k]) base += p[k++]; const f = (s.u - base) / (p[k] || 1), sh = share[k] || []; let i = 0, c = 0; while (i < spots.length - 1 && f > c + sh[i]) c += sh[i++]; const w = spots[i], e = ends[all ? person : k]; if (!w || !e) continue;
        s.on = 1; s.tx = w.x + w.w * (.06 + .88 * clamp((f - c) / (sh[i] || 1), 0, 1)); s.ty = w.y; s.tex = e.x; s.tey = e.y + (all ? s.u - .5 : f - .5) * e.h * (all ? 1 : .35 + .65 * p[k]); s.hot = all || k === pick; if (!s.a || settled) { s.x = s.tx; s.y = s.ty; s.ex = s.tex; s.ey = s.tey; if (settled) s.a = 1; }
      }
      if (settled && !on) { last = performance.now(); frame(last); } else wake();
    },
    run(v) { on = v; wake(); },
  };
}
