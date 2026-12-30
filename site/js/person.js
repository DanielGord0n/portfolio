// Puts the 3D me in a box: it looks around, blinks, follows the pointer, and says the recorded answers.
import { load } from './head.js?v=29';
import { MOUTH } from './mouth.js?v=29';
import { MOVE, PARTS, HEAD } from './move.js?v=29';
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const both = (o) => { const r = {}; for (const k in o) if (/^(jaw|tongue|lips_|chin)/.test(k)) r[k] = o[k]; else if (/^lip_(funneler|suck)/.test(k)) for (const s of k.endsWith('_b') ? ['lb', 'rb'] : k.endsWith('_t') ? ['lt', 'rt'] : ['lb', 'rb', 'lt', 'rt']) r[`${k.replace(/_[bt]$/, '')}_${s}`] = o[k]; else { r[`${k}_l`] = o[k]; r[`${k}_r`] = o[k]; } return r; };
// what the face does for each kind of sound: averages measured from five minutes of someone speaking
const SOUND = Object.fromEntries(Object.entries({
  _: {}, P: { lip_pressor: .12, chin_raiser_b: .15, lips_toward: .02 }, F: { lip_suck_b: .45, upper_lip_raiser: .39, lip_funneler_t: .1, jaw_drop: .03 }, T: { jaw_drop: .1, upper_lip_raiser: .19, lip_funneler_t: .24, lip_stretcher: .14, lip_corner_puller: .08, tongue_out: .16 },
  D: { jaw_drop: .17, upper_lip_raiser: .14, lip_funneler_b: .05, lip_funneler_t: .28, lip_stretcher: .2, lip_corner_puller: .1, tongue_up: .5 }, K: { jaw_drop: .21, upper_lip_raiser: .07, lip_funneler_b: .08, lip_funneler_t: .27, lip_stretcher: .26, lip_corner_puller: .11 },
  C: { jaw_drop: .08, upper_lip_raiser: .43, lip_funneler_t: .28, lip_pucker: .1 }, S: { jaw_drop: .05, upper_lip_raiser: .27, lip_funneler_t: .23, lip_corner_puller: .1 }, R: { jaw_drop: .22, upper_lip_raiser: .06, lip_funneler_t: .08, lip_pucker: .29 },
  A: { jaw_drop: .41, lip_funneler_b: .15, lip_funneler_t: .35, lip_stretcher: .36, lip_corner_puller: .11 }, E: { jaw_drop: .26, upper_lip_raiser: .06, lip_funneler_b: .1, lip_funneler_t: .3, lip_stretcher: .22, lip_corner_puller: .08 }, I: { jaw_drop: .22, upper_lip_raiser: .04, lip_funneler_b: .11, lip_funneler_t: .31, lip_stretcher: .3, lip_corner_puller: .11 },
  O: { jaw_drop: .38, lip_funneler_t: .06, lip_pucker: .49, lip_corner_depressor: .15 }, U: { jaw_drop: .24, lip_funneler_t: .08, lip_pucker: .56, lip_corner_depressor: .09 }, H: { jaw_drop: .29, lip_funneler_b: .12, lip_funneler_t: .35, lip_stretcher: .28 },
}).map(([k, o]) => [k, both(o)]));
const FACE = Object.fromEntries(Object.entries({
  calm: { lip_corner_puller: .06, lips_toward: .12 }, smile: { lip_corner_puller: .42, cheek_raiser: 1.1, dimpler: .15, lid_tightener: .4, outer_brow_raiser: .1 }, warm: { lip_corner_puller: .2, cheek_raiser: .3, lid_tightener: .1, outer_brow_raiser: .08 },
  keen: { inner_brow_raiser: .22, outer_brow_raiser: .26, lip_corner_puller: .12 }, unsure: { inner_brow_raiser: .55, brow_lowerer: .15, lip_corner_depressor: .16, chin_raiser_b: .2 }, think: { brow_lowerer: .32, lid_tightener: .22, lip_pressor: .18 },
}).map(([k, o]) => [k, both(o)]));
const MOOD = { hi: 'smile', fun: 'smile', who: 'warm', dunno: 'unsure', fix: 'keen', facts: 'keen', math: 'keen', tours: 'keen', lead: 'warm', mail: 'warm', grad: 'warm' };
const noise = (t, s) => Math.sin(t * .61 + s) * .5 + Math.sin(t * 1.13 + s * 2.7) * .3 + Math.sin(t * 2.07 + s * 5.1) * .2;
export { SOUND, FACE };
export const track = (s) => [...s.matchAll(/([_A-Z])(\d+)/g)].map(([, k, t]) => [t / 100, k]);
// the parts of each clip's mouth at time t: sounds slide into each other, but p, b, m, f and v always close
const mouthAt = (ev, t) => {
  let i = 0; while (i + 1 < ev.length && ev[i + 1][0] <= t + .035) i++; const out = {}, put = (o, w) => { for (const k in o) out[k] = (out[k] || 0) + o[k] * w; };
  const a = ev[i], b = ev[i + 1]; if (t + .035 < ev[0][0]) return { out, shut: 0 };
  const gap = b ? b[0] - a[0] : 1, run = Math.min(.12, gap * .85), k = b ? ease((t + .035 - (b[0] - run)) / run) : 0; put(SOUND[a[1]], 1 - k); if (b) put(SOUND[b[1]], k);
  let shut = 0, kind = 'P'; for (let j = Math.max(0, i - 1); j < Math.min(ev.length, i + 3); j++) if ('PF'.includes(ev[j][1])) { const mid = ev[j][0] + .005, s = ease(1.3 - Math.abs(t - mid) / .052); if (s > shut) { shut = s; kind = ev[j][1]; } }
  if (shut) { for (const q in out) out[q] *= 1 - shut; put(SOUND[kind], shut); } return { out, shut };
};

// a recorded answer has its own lip and jaw movement; the sounds only add the tongue and close the lips for p, b, m, f and v
const part = (s) => (/^(jaw|chin|lips)/.test(s) ? [s] : /^lip_funneler/.test(s) ? ['l', 'r'].map((q) => `lip_funneler_${q}${s.at(-1)}`) : [`${s}_l`, `${s}_r`]), NAMES = PARTS.map(part), val = (c) => { const v = c - 35; return (v > 57 ? v - 1 : v) / 89 * 1.1; };
const moveAt = (mv, m, now) => {
  const n = PARTS.length, last = mv.length / n - 1, x = clamp(now * 25 - .5, 0, last), i = Math.min(last - 1, Math.floor(x)), k = x - i, out = {}, open = 1 - m.shut;
  for (let q = 0; q < n; q++) { const v = mix(val(mv.charCodeAt(i * n + q)), val(mv.charCodeAt((i + 1) * n + q)), k) * (/^(jaw|low|upp|lip_fun|lips_)/.test(PARTS[q]) ? open : 1); for (const s of NAMES[q]) out[s] = v; }
  for (const s in m.out) if (/^tongue/.test(s)) out[s] = m.out[s]; else if (m.shut) out[s] = (out[s] || 0) + m.out[s] * m.shut * m.shut; return out;
};

// yaw, pitch, roll and brows at time now; eases in and out at the ends
const headAt = (hd, now, end) => {
  const last = hd.length / 4 - 1, x = Math.max(0, now * 12.5 - .5) % (last * 2), y = x > last ? last * 2 - x : x, i = Math.min(last - 1, Math.floor(y)), k = ease(y - i), g = ease(now / .5) * ease((end - now) / .5), at = (i, q) => { const v = hd.charCodeAt(i * 4 + q); return ((v > 92 ? v - 1 : v) - 80) / 44; };
  return [0, 1, 2, 3].map((q) => mix(at(i, q), at(i + 1, q), k) * g * (q < 3 ? .16 : 1));
};

export const person = (box, { base, audio = '/audio/mcg/', frame = [-30, 84, 1250, 1184], light = matchMedia('(max-width:900px)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) => {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); box.append(cv);
  const sound = new Audio(); let R = null, raf = 0, dead = false, seen = true, talk = null, turn = 0, last = 0, t = 0, scale = 1, slow = [], late = 0, stuck = 0, flat = false, held = false, aim = null, aimAt = -9;
  const lean = [0, 0], pos = { yaw: 0, pitch: 0, roll: 0, gx: 0, gy: 0 }, vel = { yaw: 0, pitch: 0, roll: 0 }, w = {}; let blink = 1.2 + Math.random() * 1.8, blinkT = -1, twice = false, sac = [0, 0], sacAt = 0, mood = 'calm', moodUntil = 0, push = 0, loudS = 0;
  const size = () => { const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, light ? 1.75 : 2) * scale; const W = Math.max(2, Math.round(r.width * d)), H = Math.max(2, Math.round(r.height * d)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } };
  const near = (k, to, tau, dt) => { w[k] = mix(w[k] || 0, to, 1 - Math.exp(-dt / tau)); };
  const step = (dt) => {
    t += dt; const S = R.S, want = { ...FACE[t < moodUntil || talk ? mood : 'calm'] }; let m = null, lv = 0, hd = [0, 0, 0, 0];
    if (talk) { const now = talk.now(); if (now >= talk.end) { const q = talk; talk = null; moodUntil = t + 1.1; q.over(); } else { m = mouthAt(talk.ev, now); if (talk.mv) { m.out = moveAt(talk.mv, m, now); m.real = true; } hd = still ? hd : headAt(talk.hd, now, talk.end); lv = talk.level(now); talk.each?.(now); } }
    loudS = mix(loudS, lv, 1 - Math.exp(-dt / .05)); if (lv - loudS > .3 && t - push > .55) push = t;
    const hit = Math.exp(-(t - push) * 3.6) * (talk ? 1 : 0), speak = !!m;
    if (speak) { for (const k of Object.keys(want)) if (/^lip_(corner_puller|pressor|corner)|^chin/.test(k)) want[k] *= .55; if (want.lips_toward) want.lips_toward *= .3; for (const k in m.out) want[k] = (want[k] || 0) + m.out[k] * (k === 'jaw_drop' && !m.real ? mix(.72, 1.04, loudS) : 1); for (const s of 'lr') { want[`outer_brow_raiser_${s}`] = (want[`outer_brow_raiser_${s}`] || 0) + hit * .95 + Math.max(0, hd[3]) * 1.9; want[`inner_brow_raiser_${s}`] = (want[`inner_brow_raiser_${s}`] || 0) + hit * .7 + Math.max(0, hd[3]) * 1.3; want[`brow_lowerer_${s}`] = (want[`brow_lowerer_${s}`] || 0) + Math.max(0, -hd[3]) * .7; want[`cheek_raiser_${s}`] = (want[`cheek_raiser_${s}`] || 0) + (m.out[`lip_stretcher_${s}`] || 0) * .9 + .15 + (m.out.jaw_drop || 0) * .8 + Math.max(0, noise(t * .8, 11)) * .4; want[`lid_tightener_${s}`] = (want[`lid_tightener_${s}`] || 0) * .4 + Math.max(0, noise(t * .7, 13)) * .12; want[`upper_lid_raiser_${s}`] = .22 + Math.max(0, hd[3]) * .3; } }
    // the mouth opens faster than it closes
    for (const k of new Set([...Object.keys(w), ...Object.keys(want)])) { if (k.startsWith('eyes_')) continue; const to = want[k] || 0, mouthy = /^(jaw|lip|tongue|lower|upper_lip)/.test(k); near(k, to, mouthy ? (m?.real ? .012 : speak ? (m.shut > .4 ? .014 : to > (w[k] || 0) ? .024 : .036) : .11) : .13, dt); }
    // eyes: small jumps, a blink every few seconds
    if (t > sacAt) { sacAt = t + .5 + Math.random() * 1.6; sac = Math.random() < .5 ? [0, 0] : [(Math.random() - .5) * (speak ? .2 : .12), (Math.random() - .6) * (speak ? .09 : .05)]; }
    const follow = aim && t - aimAt < 4 && !still, tx = follow ? clamp(aim[0], -1, 1) : 0, ty = follow ? clamp(aim[1], -1, 1) : 0, look = speak ? .45 : 1;
    const hy = still ? 0 : tx * .12 * look + noise(t * .5, 1) * .022 + 0, hp = still ? 0 : ty * .075 * look + noise(t * .45, 9) * .012 + 0, hr = still ? 0 : noise(t * .4, 6) * .014 + 0 + tx * .02 + (mood === 'unsure' && talk ? .045 : 0);
    for (const [k, to] of [['yaw', hy], ['pitch', hp], ['roll', hr]]) { const f = 38, c = 11.5; vel[k] += ((to - pos[k]) * f - vel[k] * c) * dt; pos[k] += vel[k] * dt; }
    const ex = clamp(tx * .42 + sac[0] - (pos.yaw + hd[0]) * (follow ? .9 : 1), -.32, .32), ey = clamp(ty * .22 + sac[1] - (pos.pitch + hd[1]) * .9, -.25, .25), q = 1 - Math.exp(-dt / .028); pos.gx = mix(pos.gx, still ? 0 : ex, q); pos.gy = mix(pos.gy, still ? 0 : ey, q);
    if (!still && blinkT < 0 && t > blink) blinkT = 0; let shut = 0; if (blinkT >= 0) { blinkT += dt; shut = blinkT < .075 ? ease(blinkT / .075) : blinkT < .10 ? 1 : 1 - ease((blinkT - .10) / .15); if (blinkT > .25) { blinkT = -1; twice = !twice && t > 4 && !speak && Math.random() < .15; blink = t + (twice ? .1 : (speak ? 1.8 : 2.4) + Math.random() * 3.4); } }
    lean[0] = mix(lean[0], (pos.yaw + hd[0]) * .62, 1 - Math.exp(-dt / .16)); lean[1] = mix(lean[1], hd[1] * 24 - hit * .9, 1 - Math.exp(-dt / .12));
    const f = S.w = { ...w }; for (const s of 'lr') { f[`eyes_closed_${s}`] = Math.max(shut, .06); const open = 1 - shut; f[`eyes_look_down_${s}`] = clamp(pos.gy / .35) * open * .8; f[`eyes_look_up_${s}`] = clamp(-pos.gy / .35) * open * .8; }
    Object.assign(S, pos, { yaw: pos.yaw + hd[0], pitch: pos.pitch + hd[1], roll: pos.roll + hd[2], open: clamp((w.jaw_drop || 0) * 2.2), sway: still ? 0 : noise(t * .3, 3) * .014 + lean[0], breath: still ? 0 : Math.sin(t * 1.5) + lean[1], time: t, frame, anchor: 'bottom' });
  };
  // No graphics card: after a few very late frames the picture under the canvas takes over. The voice and the words carry on.
  const loop = (now) => {
    raf = 0; if (dead || !seen || held) { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016, gone = last ? now - last : 16;
    if (light && !talk && gone < 30 && last) { raf = requestAnimationFrame(loop); return; } last = now; if (flat) { step(dt); if (talk) raf = requestAnimationFrame(loop); return; } size(); step(dt); R.draw();
    if (gone > 180) { late += gone; stuck++; } else late = stuck = 0; if (stuck > 2 && late > 2000) { flat = true; cv.classList.remove('on'); box.closest('.live')?.classList.remove('live'); setTimeout(() => cv.remove(), 700); if (talk) raf = requestAnimationFrame(loop); return; }
    slow.push(gone); if (slow.length === 40) { const s = slow.sort((a, b) => a - b)[20]; slow = []; if (s > 45 && scale > .55) scale *= .75; }
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (R && !raf && !dead && seen && !held && ((!still && !flat) || talk)) { last = 0; raf = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting && !document.hidden; wake(); }); io.observe(box); const vis = () => { seen = !document.hidden; wake(); }; document.addEventListener('visibilitychange', vis);
  const ro = new ResizeObserver(() => { if (R && !raf && !flat) { size(); R.draw(); } }); ro.observe(box);
  const ready = load(cv, { light, ...(base ? { base } : {}) }).then((r) => { if (dead) return; R = r; size(); step(.016); R.draw(); cv.classList.add('on'); wake(); });
  cv.addEventListener('webglcontextlost', () => { api.stop(); });
  /** Moves the mouth to a track of sounds. clock() gives the time in seconds. */
  const play = (ev, end, { clock, level = () => .6, each, feel = 'calm', mv, hd = HEAD.tours } = {}) => new Promise((done) => { talk?.over(); const t0 = performance.now(); mood = feel; talk = { ev, end, mv, hd, now: clock || (() => (performance.now() - t0) / 1000), level, each, over: () => { done(); } }; wake(); });
  const api = {
    ready, canvas: cv, sound, get R() { return R; }, step: (dt) => { size(); step(dt); if (!flat) R.draw(); },
    look(x, y) { if (x === undefined) { aim = null; return; } const r = box.getBoundingClientRect(), k = r.height || 1; aim = [(x - r.left - r.width / 2) / (k * .8), (y - r.top - k * .38) / (k * .8)]; aimAt = t; },
    /** Stops drawing while something else is in front. */
    hold(on) { held = on; wake(); },
    feel(name, s = 2) { mood = name; moodUntil = t + s; wake(); }, play,
    say(id, o = {}) { const ev = track(MOUTH[id]); return api.speak(`${audio}${id}-1.mp3?v=29`, ev, ev.at(-1)[0] + .12, { feel: MOOD[id] || 'calm', mv: MOVE[id], hd: HEAD[id], ...o }); },
    /** Plays src (or nothing) while the mouth follows ev, a list of [seconds, sound]. Resolves to false if something else was said meanwhile. */
    async speak(src, ev, end, { muted = false, loud = '', each, feel = 'calm', mv, hd } = {}) {
      const me = ++turn; sound.pause(); let heard = false; if (src) { sound.src = src; sound.muted = muted; heard = await sound.play().then(() => true, () => false); } if (me !== turn) return false; const t0 = performance.now();
      let base_ = 0, at = 0; const clock = () => { if (!heard) return (performance.now() - t0) / 1000; const c = sound.currentTime, n = performance.now(); if (c !== base_) { base_ = c; at = n; } return sound.ended ? end : c + (sound.paused ? 0 : Math.min(.25, (n - at) / 1000)); };
      await play(ev, end, { clock, level: (s) => (loud ? +loud[Math.floor(s * 25)] / 9 || 0 : .6), each, feel, mv, hd }); return me === turn;
    },
    hush() { turn++; sound.pause(); if (talk) { const q = talk; talk = null; q.over(); } },
    stop() { dead = true; api.hush(); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); cv.remove(); },
  };
  return api;
};
