// The working example in each section. The wall draws them; the text and controls beside it do the same job without it.
import { pins, still } from './site.js?v=10';
import { N } from './wall.js?v=10';
import { SEQUENCES } from './sequences.js?v=10';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const light = matchMedia('(prefers-color-scheme: light)'), color = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const near = (node, on, off, margin = '0px') => new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off?.()), { rootMargin: margin }).observe(node);
const sheet = () => new Float32Array(N * N), block = (m, x, y, w, h, v) => { for (let j = Math.max(0, y | 0); j < Math.min(N, (y + h) | 0); j++) for (let i = Math.max(0, x | 0); i < Math.min(N, (x + w) | 0); i++) m[j * N + i] = v; };

/* TellTours: the film and the recording */
const film = $('.film');
film.addEventListener('click', () => {
  const v = el('video'); v.controls = v.autoplay = v.playsInline = true; v.poster = '/media/telltours-film-2.webp';
  const s = el('source'); s.type = 'video/mp4'; s.src = `https://telltours.com/assets/film/telltours-film-r41-${innerWidth > 700 ? 1080 : 720}.mp4`;
  const box = el('div', '', 'film'); v.append(s); box.append(v); film.replaceWith(box); v.focus();
  s.addEventListener('error', () => { const a = el('a', 'The film didn’t load. Watch it on telltours.com'); a.href = 'https://telltours.com'; box.replaceChildren(a); });
});
const ride = $('.phone video'), rideBtn = $('.vid'); let held = still;
const setRide = () => { const n = light.matches ? 'ride-light' : 'ride', on = !ride.paused; ride.poster = `/media/${n}-poster.webp`; ride.replaceChildren(...['webm', 'mp4'].map((t) => { const s = el('source'); s.src = `/media/${n}.${t}`; s.type = `video/${t}`; return s; })); ride.load(); if (on) ride.play().catch(() => {}); };
const label = () => { rideBtn.textContent = ride.paused ? 'Play' : 'Pause'; }; ride.addEventListener('play', label); ride.addEventListener('pause', label); label();
near(ride, () => { if (!ride.firstElementChild) { setRide(); light.addEventListener('change', setRide); } }, null, '600px');
near(ride, () => { if (!held) ride.play().catch(() => {}); }, () => ride.pause());
rideBtn.addEventListener('click', () => { held = !ride.paused; held ? ride.pause() : ride.play(); });

/* TellTours: the fact check. Words that carry no fact are ignored; the rest are cut to a rough stem and looked up in the source. */
{
  const STOP = new Set('a an the it its is was were be been and or of to in on at for by with from that this these those his her their they he she who which as did do does had has have ever even also could can would up out into there then than when while only'.split(' '));
  const stem = (w) => w.replace(/(ing|ed|es|s|ly)$/, '').replace(/(.)\1$/, '$1'), words = (t) => t.toLowerCase().replace(/(\d),(\d)/g, '$1$2').match(/[\p{L}\d]+/gu) || [];
  const source = words($('.source').textContent), known = new Set(source.map(stem)), nums = new Set(source.filter((w) => /\d/.test(w))), SUPER = /^(most|only|first|last|never|always|all|every|\w{3,}est)$/;
  const reason = (t) => {
    const all = words(t), odd = all.find((w) => /\d/.test(w) && !nums.has(w)); if (odd) return `Not in the source: ${/^\d{5,}$/.test(odd) ? Number(odd).toLocaleString('en') : odd}`;
    const top = all.find((w) => SUPER.test(w) && !source.includes(w)); if (top) return `Not in the source: ${top}`;
    if (all.some((w) => /^(not|no|never|didn|wasn|couldn)$/.test(w))) return 'The source doesn’t back this up.';
    const body = all.filter((w) => !STOP.has(w) && !/\d/.test(w)), miss = body.filter((w) => !known.has(stem(w)));
    if (!body.length || miss.length / body.length > .34) return miss.length ? `Not in the source: ${miss.slice(0, 3).join(', ')}` : 'There’s nothing here to check.';
    return '';
  };
  const lines = ['Work began under the emperor Vespasian in 72.', 'Titus finished it in AD 80.', 'The arena was flooded every summer.', 'It could hold up to 80,000 people.', 'It took 100,000 workers to build.'].map((t) => ({ t, why: reason(t) }));
  const draft = $('.draft'), say = $('.check .sum'); let own = null, checked = false;
  // On the wall each word is a block of pins; a removed sentence sinks and is struck through.
  const draw = () => {
    const m = sheet(); [...lines, ...(own ? [own] : [])].forEach((l, j) => { const cut = checked && l.why, y = 5 + j * 23, ws = l.t.split(/\s+/), k = Math.min(2.7, (N - 6 - ws.length * 3) / ws.join('').length); let x = 2; for (const w of ws) { const b = Math.max(3, w.length * k); block(m, x, y, b, 15, cut ? .16 : .85); x += b + 3; } if (cut) block(m, 0, y + 6, x, 3, .95); });
    pins.live(0, m);
  };
  const list = () => { draft.replaceChildren(...[...lines, ...(own ? [own] : [])].map((l) => { const li = el('li', '', checked && l.why ? 'cut' : ''); li.append(el('span', l.t)); if (checked && l.why) li.append(el('small', l.why)); return li; })); draw(); };
  list(); let wait = 0;
  pins.enter($('.check'), () => { clearTimeout(wait); wait = setTimeout(() => { if (checked) return; checked = true; list(); }, still ? 0 : 1500); }, () => clearTimeout(wait));
  $('.own').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#own'), t = i.value.trim() || i.placeholder; checked = true; own = { t, why: reason(t) }; list(); say.textContent = own.why ? `Removed. ${own.why}` : 'Kept. Its words are in the source.'; });
}

/* Guidepoint: bars reach as far as the model is sure; the upright line is the limit you set */
{
  const MAIL = [['I still can’t log in', 'Help', 97], ['Please resend the March invoice', 'Billing', 93], ['The export button does nothing', 'Bugs', 88], ['Charged twice and now locked out', 'Help', 78, 'Billing'], ['Can I switch from yearly to monthly?', 'Billing', 71], ['Our security team has questions', 'Help', 57, 'Sales']];
  const rows = MAIL.map(([t, , p]) => { const li = el('li'), who = el('b'); li.append(el('span', t), el('em', `${p}%`), who); $('.mails').append(li); return [li, who]; });
  const sure = $('#sure'), many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
  const sort = () => {
    let auto = 0, wrong = 0; const at = +sure.value, m = sheet(), X = (p) => 4 + p * 1.34; $('output[for=sure]').textContent = sure.ariaValueText = `${at}%`;
    MAIL.forEach(([, to, p, bad], i) => { const ok = p >= at, [li, who] = rows[i]; li.classList.toggle('ask', !ok); li.classList.toggle('bad', !!(ok && bad)); who.textContent = ok ? (bad ? `${to}, wrong` : to) : 'Ask a person'; if (ok) { auto++; if (bad) wrong++; } block(m, 4, 8 + i * 22, X(p) - 4, 15, ok ? .85 : .3); });
    block(m, X(at) - 1, 0, 3, 142, 1); pins.live(1, m);
    $('.gp .sum').textContent = `${auto ? many(auto, 'email is', 'emails are') : 'No emails are'} sorted without a person${auto ? `, ${wrong ? `${wrong} to the wrong team` : 'all correctly'}` : ''}.`;
  };
  sure.addEventListener('input', sort); sort();
}

/* MCG: the face talks */
{
  const ANSWERS = ['Whisper turns your speech into text. I work from the text.', 'I find the right parts of the company’s documents, and a language model writes the answer from them.', 'ElevenLabs reads the answer out loud, and the sounds in that speech move my mouth.'];
  const asks = $$('.asks button'), answer = $('.answer'), MOUTH = { a: .9, e: .6, i: .45, o: .8, u: .5, y: .45, m: 0, b: 0, p: 0, f: .12, v: .12, w: .3, r: .3, l: .35 }; let talk = 0;
  asks.forEach((b, k) => b.addEventListener('click', () => {
    cancelAnimationFrame(talk); asks.forEach((x) => x.setAttribute('aria-pressed', x === b)); const text = ANSWERS[k]; if (still) { answer.textContent = text; return; }
    const said = el('span'), rest = el('span', text, 'rest'); answer.replaceChildren(said, rest); const t0 = performance.now(); let m = 0;
    const run = (now) => { const i = Math.floor((now - t0) / 52), want = i < text.length ? MOUTH[text[i].toLowerCase()] ?? .22 : 0; m += ((/[ .,]/.test(text[i] || ' ') ? .05 : want) - m) * .28; said.textContent = text.slice(0, i); rest.textContent = text.slice(i); pins.set({ mouth: m }); if (i < text.length + 12) talk = requestAnimationFrame(run); else pins.set({ mouth: 0 }); };
    talk = requestAnimationFrame(run);
  }));
  pins.enter($('.mcg'), () => {}, () => { cancelAnimationFrame(talk); pins.set({ mouth: 0 }); const r = $('.answer .rest'); if (r) answer.textContent = answer.textContent; });
}

/* WellnessLiving: requests wait on the left, servers on the right work through them */
{
  const btn = $('.wl .btn'), sum = $('.wl .sum'), count = $('.wl .count'), MAX = 8; let ok = true, wait = 14, up = 4, raf = 0, last = 0, acc = 0, arrive = 0, shown = 0, said = '', clock = 0; const jobs = Array.from({ length: MAX }, (_, i) => i / 9);
  const say = () => { const s = ok ? (wait > 50 ? 'Fixed. Servers are starting and the queue is clearing.' : 'Working. More servers start when the queue grows.') : (wait > 50 ? 'Broken. The queue keeps growing and no servers start.' : 'Broken. Watch the queue.'); if (s !== said) sum.textContent = said = s; const c = `${wait} waiting, ${up} servers`; if (count.textContent !== c) count.textContent = c; };
  const step = (dt) => {
    clock += dt; arrive += dt * (7.5 + Math.sin(clock / 2.6) * 2.5); while (arrive >= 1) { arrive--; if (wait < 200) wait++; }
    acc += dt; if (acc > .7) { acc = 0; if (ok) up += Math.sign(Math.min(MAX, Math.max(2, Math.ceil(wait / 5) + 2)) - up); else up = Math.max(2, up - 1); }
    for (let i = 0; i < MAX; i++) { jobs[i] = Math.max(0, jobs[i] - dt * 2.4); if (i < up && !jobs[i] && wait > 0) { jobs[i] = 1; wait--; } }
  };
  const draw = () => { const m = sheet(); for (let i = 0; i < Math.min(wait, 180); i++) block(m, 62 - (i / 20 | 0) * 7, 3 + (i % 20) * 7, 5, 5, .7); for (let i = 0; i < MAX; i++) { const y = 3 + i * 17.5; block(m, 76, y, 66, 14, i < up ? .4 : .12); if (i < up && jobs[i]) block(m, 76, y, 66 * (1 - jobs[i]), 14, .95); } pins.live(0, m); };
  const tick = (now) => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt); if (now - shown > 60) { shown = now; say(); draw(); } raf = requestAnimationFrame(tick); };
  const jump = () => { for (let i = 0; i < 400; i++) step(.025); say(); draw(); };
  say(); pins.enter($('.wl'), () => { draw(); if (still) return; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(tick); }, () => cancelAnimationFrame(raf));
  btn.addEventListener('click', () => { ok = !ok; btn.textContent = ok ? 'Break the autoscaler' : 'Fix the autoscaler'; if (still) jump(); say(); });
}

/* World records: the wall holds the sequence itself */
{
  const tv = $('.totals'), sum = $('.rec .sum'), first = SEQUENCES[2].rows.map((r) => [...r].map((c) => (c === '+' ? 1 : -1))); let rows = first.map((r) => [...r]), hot = '';
  const totals = () => Array.from({ length: 46 }, (_, k) => rows.reduce((t, r) => { for (let i = 0; i + k + 1 < r.length; i++) t += r[i] * r[i + k + 1]; return t; }, 0));
  const wallNow = () => { const m = sheet(); rows.forEach((r, j) => r.forEach((v, i) => block(m, 1 + i * 3, 10 + j * 32, 2, 27, `${j},${i}` === hot ? .62 : v > 0 ? .95 : .2))); pins.live(1, m); };
  const paint = () => {
    const r = tv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) return; tv.width = r.width * d; tv.height = r.height * d; const g = tv.getContext('2d'); g.scale(d, d);
    const t = totals(), b = r.width / 46, mid = r.height / 2, top = Math.max(8, ...t.map(Math.abs)); g.fillStyle = color('--dim'); g.fillRect(0, mid - 1, r.width, 2); g.fillStyle = color('--accent'); t.forEach((v, i) => { const y = v / top * (mid - 2); g.fillRect(i * b, Math.min(mid, mid - y), b * .72, Math.abs(y)); });
    const n = t.filter(Boolean).length; sum.textContent = n ? `Broken. ${n} of the 46 totals are no longer zero.` : 'All 46 totals are zero, so it works.';
  };
  const flip = (j, i) => { rows[j][i] *= -1; hot = ''; wallNow(); paint(); }, find = ([x, y]) => { const i = Math.floor((x - .5) / 3), j = Math.floor((y - 8) / 32); return (y - 8) % 32 < 30 && rows[j]?.[i] ? [j, i] : null; };
  pins.pick($('.rec'), (c) => { const f = find(c), k = f ? f.join() : ''; if (k !== hot) { hot = k; wallNow(); } return !!f; }, (c) => { const f = find(c); if (f) flip(...f); });
  pins.enter($('.rec'), wallNow, () => { hot = ''; });
  $('[data-do=flip]').addEventListener('click', () => { const j = Math.floor(Math.random() * 4); flip(j, Math.floor(Math.random() * rows[j].length)); });
  $('[data-do=reset]').addEventListener('click', () => { rows = first.map((r) => [...r]); wallNow(); paint(); });
  new ResizeObserver(paint).observe(tv); light.addEventListener('change', paint);
}
