// Puts the 3D me in a box: it looks around, blinks, follows the pointer, and says the recorded answers.
// The head is a mesh. The mouth is a set of pictures laid onto it: a film for each recorded answer, and a sheet of shapes for anything else.
import { load } from './head.js?v=40';
import { HEAD } from './move.js?v=40';
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const pair = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => [[`${k}_l`, v], [`${k}_r`, v]]));
// the brows, and how much of a smile, for each mood
const FACE = Object.fromEntries(Object.entries({ calm: {}, smile: { outer_brow_raiser: .1 }, warm: { outer_brow_raiser: .08 }, keen: { inner_brow_raiser: .22, outer_brow_raiser: .26 }, unsure: { inner_brow_raiser: .55, brow_lowerer: .15 }, think: { brow_lowerer: .32 } }).map(([k, o]) => [k, pair(o)]));
const SMILE = { smile: 1, warm: .45 }, MOOD = { hi: 'smile', fun: 'smile', who: 'warm', dunno: 'unsure', fix: 'keen', facts: 'keen', math: 'keen', tours: 'keen', lead: 'warm', mail: 'warm', grad: 'warm' };
// for speech with no film: how far each sound opens the mouth, and how round it is
const SHAPE = { _: [0, 0], P: [0, 0], F: [.12, 0], T: [.22, 0], D: [.32, 0], K: [.36, 0], C: [.25, .7], S: [.18, 0], R: [.35, .6], A: [.95, 0], E: [.6, 0], I: [.42, 0], O: [.8, 1], U: [.45, 1], H: [.5, 0] };
const shapeAt = (ev, t) => { let i = 0; while (i + 1 < ev.length && ev[i + 1][0] <= t + .03) i++; const a = SHAPE[ev[i]?.[1]] || SHAPE._, b = ev[i + 1], q = b ? SHAPE[b[1]] || SHAPE._ : a, k = b ? ease((t + .03 - b[0] + .07) / .07) : 0; return [mix(a[0], q[0], k), mix(a[1], q[1], k)]; };
const noise = (t, s) => Math.sin(t * .61 + s) * .5 + Math.sin(t * 1.13 + s * 2.7) * .3 + Math.sin(t * 2.07 + s * 5.1) * .2;

// yaw, pitch, roll and brows at time now; eases in and out at the ends
const headAt = (hd, now, end) => {
  const last = hd.length / 4 - 1, x = Math.max(0, now * 12.5 - .5) % (last * 2), y = x > last ? last * 2 - x : x, i = Math.min(last - 1, Math.floor(y)), k = ease(y - i), g = ease(now / .5) * ease((end - now) / .5), at = (i, q) => { const v = hd.charCodeAt(i * 4 + q); return ((v > 92 ? v - 1 : v) - 80) / 44; };
  return [0, 1, 2, 3].map((q) => mix(at(i, q), at(i + 1, q), k) * g * (q < 3 ? .16 : 1));
};

export const person = (box, { base, films = '/media/me/', audio = '/audio/mcg/', frame = [-30, 84, 1250, 1184], light = matchMedia('(max-width:900px)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) => {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); box.append(cv);
  const sound = Object.assign(document.createElement('video'), { playsInline: true, preload: 'auto', crossOrigin: 'anonymous' }); sound.setAttribute('playsinline', '');
  const W = 408, H = 336, mouth = Object.assign(document.createElement('canvas'), { width: W, height: H }), pen = mouth.getContext('2d', { alpha: false }); let sheet = null, film = false, lit = false, frameNo = -1, fade = 0, smiling = 0, shape = [0, 0], shown = '', R = null, raf = 0, dead = false, seen = true, talk = null, turn = 0, last = 0, t = 0, scale = 1, slow = [], late = 0, stuck = 0, flat = false, held = false, aim = null, aimAt = -9;
  // phones only let a page make sound on a player that a touch has already woken
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (!sound.src) sound.load(); }, { once: true, passive: true });
  const lean = [0, 0], pos = { yaw: 0, pitch: 0, roll: 0, gx: 0, gy: 0 }, vel = { yaw: 0, pitch: 0, roll: 0 }, w = {}; let blink = 1.2 + Math.random() * 1.8, blinkT = -1, twice = false, sac = [0, 0], sacAt = 0, mood = 'calm', moodUntil = 0, push = 0, loudS = 0;
  const size = () => { const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, light ? 1.75 : 2) * scale; const W = Math.max(2, Math.round(r.width * d)), H = Math.max(2, Math.round(r.height * d)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } };
  const near = (k, to, tau, dt) => { w[k] = mix(w[k] || 0, to, 1 - Math.exp(-dt / tau)); };
  const step = (dt) => {
    t += dt; const S = R.S, want = { ...FACE[t < moodUntil || talk ? mood : 'calm'] }; let lv = 0, hd = [0, 0, 0, 0];
    if (talk) { const now = talk.now(); if (now >= talk.end) { const q = talk; talk = null; moodUntil = t + 1.1; q.over(); } else { hd = still ? hd : headAt(talk.hd, now, talk.end); lv = talk.level(now); talk.each?.(now); } }
    loudS = mix(loudS, lv, 1 - Math.exp(-dt / .05)); if (lv - loudS > .3 && t - push > .55) push = t;
    const hit = Math.exp(-(t - push) * 3.6) * (talk ? 1 : 0), speak = !!talk;
    if (speak) for (const s of 'lr') { want[`outer_brow_raiser_${s}`] = (want[`outer_brow_raiser_${s}`] || 0) + hit * .95 + Math.max(0, hd[3]) * 1.9; want[`inner_brow_raiser_${s}`] = (want[`inner_brow_raiser_${s}`] || 0) + hit * .7 + Math.max(0, hd[3]) * 1.3; want[`brow_lowerer_${s}`] = (want[`brow_lowerer_${s}`] || 0) + Math.max(0, -hd[3]) * .7; }
    for (const k of new Set([...Object.keys(w), ...Object.keys(want)])) near(k, want[k] || 0, .13, dt);
    // eyes: small jumps, a blink every few seconds
    if (t > sacAt) { sacAt = t + .5 + Math.random() * 1.6; sac = Math.random() < .62 ? [0, 0] : [(Math.random() - .5) * .11, (Math.random() - .5) * .04]; }
    const follow = aim && t - aimAt < 4 && !still, tx = follow ? clamp(aim[0], -1, 1) : 0, ty = follow ? clamp(aim[1], -1, 1) : 0, look = speak ? .45 : 1;
    const hy = still ? 0 : tx * .12 * look + noise(t * .5, 1) * .022 + 0, hp = still ? 0 : ty * .075 * look + noise(t * .45, 9) * .012 + 0, hr = still ? 0 : noise(t * .4, 6) * .014 + 0 + tx * .02 + (mood === 'unsure' && talk ? .045 : 0);
    for (const [k, to] of [['yaw', hy], ['pitch', hp], ['roll', hr]]) { const f = 38, c = 11.5; vel[k] += ((to - pos[k]) * f - vel[k] * c) * dt; pos[k] += vel[k] * dt; }
    const ex = clamp(tx * .42 + sac[0] - (pos.yaw + hd[0]) * (follow ? .9 : 1), -.32, .32), ey = clamp(ty * .22 + sac[1] - (pos.pitch + hd[1]) * .9, -.25, .25), q = 1 - Math.exp(-dt / .028); pos.gx = mix(pos.gx, still ? 0 : ex, q); pos.gy = mix(pos.gy, still ? 0 : ey, q);
    if (!still && blinkT < 0 && t > blink) blinkT = 0; let shut = 0; if (blinkT >= 0) { blinkT += dt; shut = blinkT < .075 ? ease(blinkT / .075) : blinkT < .10 ? 1 : 1 - ease((blinkT - .10) / .15); if (blinkT > .25) { blinkT = -1; twice = !twice && t > 4 && !speak && Math.random() < .15; blink = t + (twice ? .1 : (speak ? 1.8 : 2.4) + Math.random() * 3.4); } }
    lean[0] = mix(lean[0], (pos.yaw + hd[0]) * .62, 1 - Math.exp(-dt / .16)); lean[1] = mix(lean[1], hd[1] * 24 - hit * .9, 1 - Math.exp(-dt / .12));
    S.w = w;
    S.look = [clamp(pos.gx * 38, -7, 7), clamp(pos.gy * 34, -2.5, 3)]; const lid = 5 * Math.max(shut, clamp(pos.gy * 1.1, 0, .16) + smiling * .05); S.shut = [lid, lid];
    S.talk = lips(dt, speak);
    Object.assign(S, pos, { yaw: pos.yaw + hd[0], pitch: pos.pitch + hd[1], roll: pos.roll + hd[2], sway: still ? 0 : noise(t * .3, 3) * .014 + lean[0], breath: still ? 0 : Math.sin(t * 1.5) + lean[1], time: t, frame, anchor: 'bottom' });
  };
  // browsers turn film into colour in slightly different ways: match the first frame, which is the resting mouth, to the resting picture
  const mean = (src, ...at) => { const c = Object.assign(document.createElement('canvas'), { width: 4, height: 4 }), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, ...at, 0, 0, 4, 4); const d = x.getImageData(0, 0, 4, 4).data, m = [0, 0, 0]; d.forEach((v, i) => { if (i % 4 < 3) m[i % 4] += v / 16; }); return m; };
  const match = () => { try { const a = mean(sheet, 0, 0, W, H), b = mean(mouth, 0, 0, W, H); R.S.tint = a.map((v, i) => clamp(v / b[i], .92, 1.08)); } catch { R.S.tint = [1, 1, 1]; } };
  // the picture for the mouth right now, and how much of it to show over the resting one
  const lips = (dt, speak) => {
    if (film && sound.ended) film = false; const filming = film && !sound.paused && !sound.ended && sound.readyState > 1, glide = 1 - Math.exp(-dt / .16);
    if (filming) { if (sound.currentTime !== frameNo) { frameNo = sound.currentTime; pen.drawImage(sound, 0, 0, W, H); shown = ''; if (!lit && sheet) { lit = true; if (frameNo < .13) match(); } R.talk(mouth); } smiling = mix(smiling, 0, glide); return fade = Math.min(1, fade + dt / .06); }
    const to = speak && !film ? shapeAt(talk.ev, talk.now()) : [0, 0], q = 1 - Math.exp(-dt / .022); shape = [mix(shape[0], to[0], q), mix(shape[1], to[1], q)];
    smiling = mix(smiling, sheet && !film && !speak && t < moodUntil ? SMILE[mood] || 0 : 0, glide); if (!sheet) return fade = Math.max(0, fade - dt / .12);
    const on = Math.max(shape[0], shape[1], smiling); if (on < .01) return fade = Math.max(0, fade - dt / .12); if (shown === '' && fade > .02) { return fade = Math.max(0, fade - dt / .09); }
    const tile = (row, x, a) => { const c = clamp(x) * 5, i = Math.min(4, Math.floor(c)); [[i, 1], [i + 1, c - i]].forEach(([n, k]) => { if (k * a < .004) return; pen.globalAlpha = n === i ? a : a * k; pen.drawImage(sheet, n * W, row * H, W, H, 0, 0, W, H); }); pen.globalAlpha = 1; };
    const key = [...shape, smiling].map((x) => Math.round(x * 90)).join(); if (key !== shown) { shown = key; R.S.tint = [1, 1, 1]; if (smiling > Math.max(...shape)) tile(2, smiling, 1); else { tile(0, shape[0], 1); if (shape[1] > .02) tile(1, shape[0], shape[1]); } R.talk(mouth); } return fade = 1;
  };
  // No graphics card: after a few very late frames the picture under the canvas takes over. The voice and the words carry on.
  const loop = (now) => {
    raf = 0; if (dead || !seen || held) { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016, gone = last ? now - last : 16;
    last = now; if (flat) { step(dt); if (talk) raf = requestAnimationFrame(loop); return; } size(); step(dt); R.draw();
    if (gone > 180) { late += gone; stuck++; } else late = stuck = 0; if (stuck > 2 && late > 2000) { flat = true; cv.classList.remove('on'); box.closest('.live')?.classList.remove('live'); setTimeout(() => cv.remove(), 700); if (talk) raf = requestAnimationFrame(loop); return; }
    slow.push(gone); if (slow.length === 30) { const s = slow.sort((a, b) => a - b)[15]; slow = []; if (s > 38 && scale > .5) scale *= .85; }
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (R && !raf && !dead && seen && !held && ((!still && !flat) || talk)) { last = 0; raf = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting && !document.hidden; wake(); }); io.observe(box); const vis = () => { seen = !document.hidden; wake(); }; document.addEventListener('visibilitychange', vis);
  const ro = new ResizeObserver(() => { if (R && !raf && !flat) { size(); R.draw(); } }); ro.observe(box);
  const ready = load(cv, { light, ...(base ? { base } : {}) }).then((r) => { if (dead) return; R = r; size(); step(.016); R.draw(); cv.classList.add('on'); wake(); const im = new Image(); im.src = `${base || '/media/me/'}shapes-7.webp`; im.decode().then(() => createImageBitmap(im)).then((x) => { sheet = x; }, () => {}); });
  cv.addEventListener('webglcontextlost', () => { api.stop(); });
  /** Moves the mouth to a track of sounds. clock() gives the time in seconds. */
  const play = (ev, end, { clock, level = () => .6, each, feel = 'calm', hd = HEAD.tours } = {}) => new Promise((done) => { talk?.over(); const t0 = performance.now(); mood = feel; talk = { ev, end, hd, now: clock || (() => (performance.now() - t0) / 1000), level, each, over: () => { done(); } }; wake(); });
  const api = {
    ready, canvas: cv, sound, get R() { return R; }, step: (dt) => { size(); step(dt); if (!flat) R.draw(); },
    look(x, y) { if (x === undefined) { aim = null; return; } const r = box.getBoundingClientRect(), k = r.height || 1; aim = [(x - r.left - r.width / 2) / (k * .8), (y - r.top - k * .38) / (k * .8)]; aimAt = t; },
    /** Stops drawing while something else is in front. */
    hold(on) { held = on; wake(); },
    feel(name, s = 2) { mood = name; moodUntil = t + s; wake(); }, play,
    /** Says a recorded answer. Resolves to false if something else was said meanwhile. */
    async say(id, { muted = false, loud = '', each } = {}) {
      const me = ++turn, end = loud.length / 25; sound.pause(); film = true; lit = false; frameNo = -1; sound.src = `${films}say-${id}-1.mp4`; sound.muted = muted;
      let ok = await sound.play().then(() => true, () => false); if (me !== turn) return false;
      // the film won't play here: the recording alone, with the mouth following how loud it is
      if (!ok && sound.error) return api.speak(`${audio}${id}-1.mp3?v=40`, [[0, '_'], ...[...loud].flatMap((c, i) => (i % 3 ? [] : [[i / 25, +c > 6 ? 'A' : +c > 4 ? 'E' : +c > 2 ? 'S' : '_']]))], end, { muted, loud, each, feel: MOOD[id] || 'calm', hd: HEAD[id] });
      if (!ok) { sound.muted = true; ok = await sound.play().then(() => true, () => false); if (me !== turn) return false; } film = ok; const t0 = performance.now();
      await play([[0, '_']], end, { clock: ok ? () => (sound.ended ? end : sound.currentTime) : () => (performance.now() - t0) / 1000, level: (s) => +loud[Math.floor(s * 25)] / 9 || 0, each, feel: MOOD[id] || 'calm', hd: HEAD[id] }); return me === turn;
    },
    /** Says anything else: src is the sound, ev a list of [seconds, sound]. */
    async speak(src, ev, end, { muted = false, loud = '', each, feel = 'calm', hd } = {}) {
      const me = ++turn; sound.pause(); film = false; let heard = false; if (src) { sound.src = src; sound.muted = muted; heard = await sound.play().then(() => true, () => false); } if (me !== turn) return false; const t0 = performance.now();
      let base_ = 0, at = 0; const clock = () => { if (!heard) return (performance.now() - t0) / 1000; const c = sound.currentTime, n = performance.now(); if (c !== base_) { base_ = c; at = n; } return sound.ended ? end : c + (sound.paused ? 0 : Math.min(.25, (n - at) / 1000)); };
      await play(ev, end, { clock, level: (s) => (loud ? +loud[Math.floor(s * 25)] / 9 || 0 : .6), each, feel, hd }); return me === turn;
    },
    hush() { turn++; sound.pause(); film = false; if (talk) { const q = talk; talk = null; q.over(); } },
    stop() { dead = true; api.hush(); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); cv.remove(); },
  };
  return api;
};
