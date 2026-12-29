// The working example in each section. Every section reads fine without this file.
import { wall } from './wall.js?v=9';
import { SEQUENCES } from './sequences.js?v=9';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, light = matchMedia('(prefers-color-scheme: light)');
const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const near = (node, on, off, margin = '0px') => new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off?.()), { rootMargin: margin }).observe(node);
const canvas2d = (cv) => { // sized to the screen; returns the context and the size in CSS pixels
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, r.width, r.height); return [g, r.width, r.height];
};

/* TellTours */
const film = $('.film');
film.addEventListener('click', () => {
  const v = el('video'); v.controls = v.autoplay = v.playsInline = true; v.poster = '/media/telltours-film.webp';
  const s = el('source'); s.type = 'video/mp4'; s.src = `https://telltours.com/assets/film/telltours-film-r41-${innerWidth > 1000 ? 1080 : 720}.mp4`;
  const box = el('div', '', 'film'); v.append(s); box.append(v); film.replaceWith(box); v.focus();
  s.addEventListener('error', () => { const a = el('a', 'The film didn’t load. Watch it on telltours.com'); a.href = 'https://telltours.com'; box.append(a); });
});
const ride = $('.phone video'), rideBtn = $('.vid');
let held = still;
const setRide = () => {
  const n = light.matches ? 'ride-light' : 'ride', on = !ride.paused; ride.poster = `/media/${n}-poster.webp`;
  ride.replaceChildren(...['webm', 'mp4'].map((t) => { const s = el('source'); s.src = `/media/${n}.${t}`; s.type = `video/${t}`; return s; })); ride.load(); if (on) ride.play().catch(() => {});
};
const label = () => { rideBtn.textContent = ride.paused ? 'Play the recording' : 'Pause the recording'; };
ride.addEventListener('play', label); ride.addEventListener('pause', label); label();
near(ride, () => { if (!ride.firstElementChild) { setRide(); light.addEventListener('change', setRide); } }, null, '600px');
near(ride, () => { if (!held) ride.play().catch(() => {}); }, () => ride.pause());
rideBtn.addEventListener('click', () => { held = !ride.paused; held ? ride.pause() : ride.play(); });

// Words that carry no fact are ignored; the rest are cut to a rough stem and looked up in the source.
const STOP = new Set('a an the it its is was were be been and or of to in on at for by with from that this these those his her their they he she who which as did do does had has have ever even also could can would up out into there then than when while only'.split(' '));
const stem = (w) => w.replace(/(ing|ed|es|s|ly)$/, '').replace(/(.)\1$/, '$1'), words = (t) => t.toLowerCase().replace(/(\d),(\d)/g, '$1$2').match(/[\p{L}\d]+/gu) || [];
const source = words($('.source').textContent), known = new Set(source.map(stem)), nums = new Set(source.filter((w) => /\d/.test(w)));
const SUPER = /^(most|only|first|last|never|always|all|every|\w{3,}est)$/;
const reason = (t) => {
  const all = words(t), odd = all.find((w) => /\d/.test(w) && !nums.has(w)); if (odd) return `The source doesn’t say ${/^\d{5,}$/.test(odd) ? Number(odd).toLocaleString('en') : odd}.`;
  const top = all.find((w) => SUPER.test(w) && !source.includes(w)); if (top) return `The source doesn’t say “${top}”.`;
  if (all.some((w) => /^(not|no|never|didn|wasn|couldn)$/.test(w))) return 'The source doesn’t back this up.';
  const body = all.filter((w) => !STOP.has(w) && !/\d/.test(w)), miss = body.filter((w) => !known.has(stem(w)));
  if (!body.length || miss.length / body.length > .34) return miss.length ? `Not in the source: ${miss.slice(0, 3).join(', ')}.` : 'There’s nothing here to check.';
  return '';
};
const draft = $('.draft'), judge = (t, mine) => { const li = el('li'), why = reason(t); li.append(el('span', t), el('small', why ? `Removed. ${why}` : mine ? 'Kept. Its words are in the source.' : 'Kept.')); draft.append(li); requestAnimationFrame(() => requestAnimationFrame(() => li.classList.toggle('cut', !!why))); return li; };
draft.removeAttribute('aria-live');
const STORY = ['Work began under the emperor Vespasian in 72.', 'Titus finished it in AD 80.', 'The arena was flooded every summer for swimming lessons.', 'It could hold up to 80,000 people.', 'It took exactly 100,000 workers to build.'];
let told = false;
near($('.check'), () => { if (told) return; told = true; STORY.forEach((t, i) => setTimeout(() => judge(t), still ? 0 : i * 450)); }, null, '-15%');
let own;
$('.own').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#own'), t = (i.value.trim() || i.placeholder); draft.setAttribute('aria-live', 'polite'); own?.remove(); own = judge(t, true); });

/* Guidepoint */
const MAIL = [ // text, the model's pick, how sure, the right answer when the pick is wrong
  ['I reset my password and still can’t log in', 'Help', 97], ['Could you send the March invoice again?', 'Billing', 95], ['Do you have a plan for a team of 50?', 'Sales', 93], ['The export button does nothing', 'Bugs', 91],
  ['I was charged twice and now I’m locked out', 'Help', 78, 'Billing'], ['Can I switch from yearly to monthly?', 'Billing', 74], ['Love the update, but where did search go?', 'Bugs', 61, 'Help'], ['We’re interested, but our security team has questions', 'Help', 55, 'Sales']];
const mails = MAIL.map(([t, to, p]) => { const li = el('li'), who = el('span', '', 'who2'); li.style.setProperty('--p', p); li.append(el('span', t), el('em', `${p}%`), who); $('.mails').append(li); return [li, who, to]; });
const sure = $('#sure'), plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const sort = () => {
  let auto = 0, wrong = 0; const at = +sure.value; $('output[for=sure]').textContent = sure.ariaValueText = `${at}%`;
  mails.forEach(([li, who, to], i) => {
    const ok = MAIL[i][2] >= at, bad = MAIL[i][3]; li.classList.toggle('ask', !ok); who.replaceChildren(ok ? `Sent to ${to}` : 'A person checks');
    if (ok) { auto++; if (bad) { wrong++; who.append(el('small', `Wrong: it was for ${bad}`)); } }
  });
  $('.sort .sum').textContent = `${auto ? plural(auto, 'email goes', 'emails go') : 'No emails go'} out without a person${auto ? `, ${wrong ? plural(wrong, 'of them to the wrong team', 'of them to the wrong team') : 'all to the right team'}` : ''}. ${auto === 8 ? 'None wait' : plural(8 - auto, 'waits', 'wait')} for a person.`;
};
sure.addEventListener('input', sort); sort();

/* The two smaller pin walls */
const pins = (cv, on) => { // starts when the section is close; the still picture stays if this can't run
  let w = null, busy = false; near(cv, async () => {
    if (busy) return; busy = true;
    try { w = await wall(cv, { src: '/media/wall/shapes.png?v=9', still, solo: true, shape: cv.dataset.shape, onslow: () => { cv.remove(); on(null); } }); cv.classList.add('on'); on(w); } catch { cv.remove(); }
  }, null, '300px');
};

/* MCG */
const ANSWERS = ['Whisper turns your speech into text. I work from the text.', 'From the company’s documents. I look for the passages that match your question, and a language model writes the answer from them.', 'The answer becomes speech with ElevenLabs. The sounds in that speech move my mouth.'];
const asks = $$('.asks button'), answer = $('.answer'), steps = $$('.steps li');
let face = null, talk = 0; pins($('.mcg canvas'), (w) => { face = w; });
const SHAPE = { a: .9, e: .6, i: .45, o: .8, u: .5, y: .45, m: 0, b: 0, p: 0, f: .12, v: .12, w: .3, r: .3, l: .35 };
asks.forEach((b, k) => b.addEventListener('click', () => {
  cancelAnimationFrame(talk); asks.forEach((x) => x.setAttribute('aria-pressed', x === b)); const text = ANSWERS[k], light = (n) => steps.forEach((s, i) => s.classList.toggle('on', i === n));
  answer.replaceChildren(); const said = el('span'), rest = el('span', text, 'rest'); answer.append(said, rest);
  if (still) { said.textContent = text; rest.remove(); return; }
  const t0 = performance.now(); let m = 0;
  const run = (now) => {
    const t = now - t0; if (t < 1350) { light(Math.floor(t / 450)); talk = requestAnimationFrame(run); return; }
    light(3); const i = Math.floor((t - 1350) / 52), want = i < text.length ? SHAPE[text[i].toLowerCase()] ?? .22 : 0; m += ((/[ .,]/.test(text[i] || ' ') ? .05 : want) - m) * .28;
    said.textContent = text.slice(0, i); rest.textContent = text.slice(i); face?.set({ mouth: m });
    if (i < text.length + 12) talk = requestAnimationFrame(run); else { light(-1); face?.set({ mouth: 0 }); }
  }; talk = requestAnimationFrame(run);
}));

/* WellnessLiving: requests wait on the left, servers on the right work through them */
{
  const cv = $('.queue canvas'), btn = $('.queue .btn'), sum = $('.queue .sum'), MAX = 8;
  let ok = true, wait = 22, up = 3, seen = false, raf = 0, last = 0, acc = 0, arrive = 0, serve = 0, said = ''; const jobs = Array(MAX).fill(0);
  const say = () => { const s = ok ? (wait > 60 ? 'Fixed. More servers are starting and the queue is clearing.' : 'Working: servers are added as the queue grows.') : (wait > 60 ? 'Broken: the queue keeps growing and no servers are added.' : 'Broken. Watch the queue.'); if (s !== said) sum.textContent = said = s; };
  const step = (dt) => {
    const load = 7.5 + Math.sin(last / 2600) * 2.5; arrive += dt * load; while (arrive >= 1) { arrive--; if (wait < 240) wait++; }
    acc += dt; if (acc > .7) { acc = 0; if (ok) { const want = Math.min(MAX, Math.max(2, Math.ceil(wait / 5) + 2)); up += Math.sign(want - up); } else up = Math.max(2, up - 1); }
    for (let i = 0; i < MAX; i++) { jobs[i] = Math.max(0, jobs[i] - dt * 2.4); if (i < up && !jobs[i] && wait > 0) { jobs[i] = 1; wait--; } }
  };
  const paint = () => {
    const [g, w, h] = canvas2d(cv), ink = color('--ink'), acc2 = color('--accent'), dim = color('--dim'), top = 34, narrow = w < 560, cell = narrow ? 11 : 15, rows = Math.floor((h - top) / cell), sx = w * (narrow ? .66 : .7);
    g.font = '500 16px Saira, sans-serif'; g.fillStyle = ink; g.fillText(`${wait} waiting`, 0, 16); g.fillText(`${up} ${up === 1 ? 'server' : 'servers'}`, sx, 16);
    const cols = Math.floor((sx - 26) / cell); for (let i = 0; i < Math.min(wait, cols * rows); i++) { const c = cols - 1 - Math.floor(i / rows), r = i % rows; g.fillStyle = ink; g.beginPath(); g.arc(c * cell + cell / 2, top + r * cell + cell / 2, cell * .33, 0, 7); g.fill(); }
    const sh = (h - top) / MAX; for (let i = 0; i < MAX; i++) { const y = top + i * sh, bw = w - sx, on = i < up; g.globalAlpha = on ? 1 : .28; g.strokeStyle = on ? acc2 : dim; g.lineWidth = 2; g.strokeRect(sx + 1, y + 3, bw - 2, sh - 8); if (jobs[i]) { g.fillStyle = acc2; g.fillRect(sx + 1, y + 3, (bw - 2) * (1 - jobs[i]), sh - 8); } } g.globalAlpha = 1;
  };
  const tick = (now) => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt); say(); paint(); raf = seen ? requestAnimationFrame(tick) : 0; };
  const jump = () => { for (let i = 0; i < 400; i++) { last += 25; step(.025); } say(); paint(); };
  near(cv, () => { seen = true; if (still) jump(); else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, () => { seen = false; });
  btn.addEventListener('click', () => { ok = !ok; btn.textContent = ok ? 'Break the autoscaler' : 'Fix the autoscaler'; if (still) jump(); say(); });
  if (still) { new ResizeObserver(paint).observe(cv); light.addEventListener('change', paint); }
}

/* World records */
{
  const cv = $('.cells'), tv = $('.totals'), sum = $('.seq .sum'), first = SEQUENCES[2].rows.map((r) => [...r].map((c) => (c === '+' ? 1 : -1))); let rows = first.map((r) => [...r]), hot = null, geo;
  const totals = () => Array.from({ length: 46 }, (_, k) => rows.reduce((t, r) => { for (let i = 0; i + k + 1 < r.length; i++) t += r[i] * r[i + k + 1]; return t; }, 0));
  const paint = () => {
    const w = cv.parentElement.clientWidth, c = w / 47, ch = Math.max(c, 20); cv.style.height = `${ch * 4 + 12}px`; const [g] = canvas2d(cv), ink = color('--ink'), acc = color('--accent'), line = color('--line'); geo = [c, ch];
    rows.forEach((r, j) => r.forEach((v, i) => { const x = i * c, y = j * (ch + 4), s = c - Math.max(1, c * .1), sh = ch - Math.max(1, c * .1), bad = v !== first[j][i]; g.fillStyle = bad ? acc : v > 0 ? ink : line; g.fillRect(x, y, s, sh); if (hot && hot[0] === j && hot[1] === i) { g.strokeStyle = acc; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, s - 3, sh - 3); } }));
    const t = totals(), [q, W, H] = canvas2d(tv), b = W / 46, mid = H / 2, top = Math.max(8, ...t.map(Math.abs)); q.fillStyle = color('--dim'); q.fillRect(0, mid - 1, W, 2); q.fillStyle = acc; t.forEach((v, i) => { const y = v / top * (mid - 4); q.fillRect(i * b, Math.min(mid, mid - y), b * .78, Math.abs(y)); });
    const n = t.filter(Boolean).length; sum.textContent = n ? `${n} of the 46 totals are no longer zero.` : 'All 46 totals are zero. That’s what makes it a base sequence.';
  };
  const flip = (j, i) => { rows[j][i] *= -1; paint(); }, find = (e) => { const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / geo[0]), j = Math.floor((e.clientY - r.top) / (geo[1] + 4)); return rows[j]?.[i] ? [j, i] : null; };
  cv.addEventListener('click', (e) => { const c = find(e); if (c) flip(...c); });
  cv.addEventListener('pointermove', (e) => { const c = find(e); if (String(c) !== String(hot)) { hot = c; paint(); } }); cv.addEventListener('pointerleave', () => { hot = null; paint(); });
  $('[data-do=flip]').addEventListener('click', () => { const j = Math.floor(Math.random() * 4); flip(j, Math.floor(Math.random() * rows[j].length)); });
  $('[data-do=reset]').addEventListener('click', () => { rows = first.map((r) => [...r]); paint(); });
  new ResizeObserver(paint).observe(cv.parentElement); light.addEventListener('change', paint);
}

/* Recivity */
{
  const days = $('#days'), sum = $('.rv .sum'); let vault = null, raf = 0; const at = { turn: 0, open: 0 };
  const go = () => {
    const d = +days.value; $('output[for=days]').textContent = d; days.ariaValueText = `${d} days`;
    sum.textContent = d <= 30 ? 'The vault is locked. Only you can open it.' : d <= 36 ? 'Your check-in is due. The vault is still locked.' : d <= 43 ? 'You get a first reminder. The vault is still locked.' : d <= 50 ? 'You get a second reminder. The vault is still locked.' : 'No answer, so the vault opens for the people you chose.';
    const want = { turn: Math.min(d, 50) / 50 * 4.4, open: d > 50 ? 1 : 0 };
    if (!vault) return; if (still) { vault.set(want); return; }
    cancelAnimationFrame(raf); const run = () => { let far = 0; for (const k of ['turn', 'open']) { const g = want[k] - at[k]; at[k] += g * .09; far += Math.abs(g); } if (far < .004) Object.assign(at, want); vault?.set(at); if (far >= .004) raf = requestAnimationFrame(run); }; run();
  };
  days.addEventListener('input', go); go(); pins($('.rv canvas'), (w) => { vault = w; go(); });
}
