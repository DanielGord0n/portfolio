// The home page's opening and the MCG page: a 3D me answers questions out loud. A small model in this browser finds which of my notes answers yours.
import { NOTES } from './notes.js?v=33';
import { SAID, DUNNO } from './said.js?v=33';
import { timing, guess } from './speech.js?v=33';
const $ = (q) => document.querySelector(q), el = (t, x = '') => Object.assign(document.createElement(t), { textContent: x });
const stage = $('.talk'), box = $('.talk .pic'), home = document.body.classList.contains('home'), asked = $('.asked'), reply = $('.reply'), more = $('.onto'), hint = $('.own .note'), own = $('#ask'), quiet = $('.quiet'), picks = [...document.querySelectorAll('.picks button')];

/* Me. The still picture is there first, and the 3D one takes its place in the same pose. I look at whatever you're pointing at. */
let p = null, behind = home; // on the home page the pins are in front of me until you ask
stage.addEventListener('ask', () => { behind = false; p?.hold(false); });
(async () => {
  document.readyState === 'complete' || await new Promise((r) => addEventListener('load', r)); if (navigator.connection?.saveData) return stage.dispatchEvent(new Event('nome'));
  try { const { person } = await import('./person.js?v=33'), q = person(box); await q.ready; q.hold(behind); p = q; stage.classList.add('live'); stage.dispatchEvent(new CustomEvent('me', { detail: q })); if (!home) q.feel('smile', 2.2); q.canvas.addEventListener('webglcontextlost', () => { p = null; stage.classList.remove('live'); }); } catch { stage.dispatchEvent(new Event('nome')); stage.classList.remove('live'); box.querySelector('canvas')?.remove(); }
})();
stage.addEventListener('pointermove', (e) => p?.look(e.clientX, e.clientY), { passive: true });
const lookAt = (n) => { const r = n.getBoundingClientRect(); p?.look(r.left + r.width / 2, r.top); };
[...picks, own].forEach((n) => n.addEventListener('focus', () => lookAt(n))); own.addEventListener('input', () => lookAt(own));

/* Speaking: the recording plays, the mouth follows its sounds, and each word lights up when it's said. With the sound off, it runs on a clock. */
const alone = new Audio(); let turn = 0, muted = false;
const link = (note) => { const a = more.firstElementChild; more.hidden = false; a.href = !note ? 'mailto:gordondan2@gmail.com' : note.page === '/mcg' && !home ? '#more' : note.page; a.textContent = !note ? 'Email me' : note.id === 'how' ? 'How it works' : note.page === '/mcg' && !home ? 'More below' : note.id === 'mail' ? 'Go to Contact' : `More on the ${note.from} page`; };
// what: the words, when each one starts, how loud, and the sound to play
const tell = async (question, note, what, run) => {
  const me = ++turn, { text, t, loud, src } = what; alone.pause(); p?.hush(); p?.look();
  stage.dispatchEvent(new Event('ask')); asked.textContent = question; reply.replaceChildren(...text.split(' ').map((x) => el('span', `${x} `))); link(note); stage.classList.add('talking', 'asking');
  const top = box.getBoundingClientRect().top; if (top < 60 || reply.getBoundingClientRect().bottom > innerHeight) scrollBy({ top: top - 64 });
  let beat = 0; const spans = [...reply.children], light = (now) => { if (me !== turn) return; spans.forEach((s, i) => s.classList.toggle('said', t[i] <= now + .04)); if (+loud[Math.floor(now * 25)] > 7 && now - beat > .9) { beat = now; stage.dispatchEvent(new Event('beat')); } };
  if (p) await run(p, { muted, loud, each: light });
  else { // no 3D here: the words and the voice still work
    let heard = false; if (src) { alone.src = src; alone.muted = muted; heard = await alone.play().then(() => true, () => false); } const from = performance.now();
    while (me === turn) { const now = heard ? alone.currentTime : (performance.now() - from) / 1000; light(now); if (heard ? alone.ended : now > loud.length / 25) break; await new Promise(requestAnimationFrame); }
  }
  if (me !== turn) return; spans.forEach((s) => s.classList.add('said')); stage.classList.remove('talking');
};
const say = (id, question) => { const note = NOTES.find((n) => n.id === id), key = note ? id : 'dunno'; return tell(question, note, { text: note ? note.a : DUNNO, ...SAID[key], src: `/audio/mcg/${key}-1.mp3?v=33` }, (q, o) => q.say(key, o)); };
picks.forEach((b) => b.addEventListener('click', () => { own.value = ''; say(b.dataset.id, b.textContent); }));
quiet.addEventListener('click', () => { muted = !muted; alone.muted = muted; if (p) p.sound.muted = muted; quiet.textContent = muted ? 'Turn sound on' : 'Turn sound off'; });

/* Your own question. If the server can answer in its own words, it does. If not, a small model here finds the recorded note that fits; it loads the first time you click into the box. */
let worker = null, ready = false, waiting = '', last = 0, server = null, url = '';
const explain = (written) => document.querySelectorAll('.how :is(.local, .written)').forEach((n) => { n.hidden = n.classList.contains('written') !== written; });
const online = () => (server ??= fetch('/api/ask').then((r) => (r.ok ? r.json() : {})).then((o) => !!o.on, () => false).then((on) => { if (on) { hint.textContent = 'Google’s Gemini writes the answer. Please don’t type anything private.'; explain(true); } return on; }));
const post = (o) => fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(16000) }).then((r) => { if (!r.ok) throw Error(r.status); return r; });
const FROM = { '/about': 'About', '/guidepoint': 'Guidepoint', '/telltours': 'TellTours', '/wellnessliving': 'WellnessLiving', '/base-sequences': 'Math research', '/experience': 'Experience', '/mcg': 'MCG' };
const write = async (q) => {
  const me = ++turn; p?.hush(); p?.feel('think', 12); stage.classList.remove('talking'); stage.classList.add('asking'); asked.textContent = q; reply.textContent = 'One second.'; more.hidden = true;
  const o = await (await post({ q })).json(); if (me !== turn) return; if (!o.answer) return say('dunno', q);
  const wav = await post({ answer: o.answer, sig: o.sig }).then((r) => r.arrayBuffer()).catch(() => null); if (me !== turn) return;
  const s = wav ? timing(wav, o.answer) : guess(o.answer), note = o.page === '/#contact' ? { id: 'mail', page: o.page } : { page: o.page, from: FROM[o.page] }; URL.revokeObjectURL(url); url = wav ? URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })) : '';
  await tell(q, note, { text: o.answer, ...s, src: url }, (x, k) => x.speak(url, s.ev, s.end, { ...k, feel: 'warm' }));
};
const local = () => { const q = own.value.trim(); if (!q) return; start(); p?.feel('think', 8); if (!ready) { waiting = q; return; } waiting = ''; worker.postMessage([++last, q]); };
const send = async () => { const q = own.value.trim(); if (!q) return own.focus(); if (await online()) { try { return await write(q); } catch { server = Promise.resolve(false); explain(false); hint.textContent = 'Using my short notes for now.'; } } local(); };
const start = () => {
  if (worker) return; hint.textContent = 'Loading the model'; worker = new Worker('/js/asker.js?v=33', { type: 'module' });
  worker.onmessage = ({ data: [kind, a, id] }) => {
    if (kind === 'load') hint.textContent = `Loading the model, ${Math.round(a * 100)}%`;
    else if (kind === 'ready') { ready = true; hint.textContent = 'The model runs in your browser, so your question stays with you.'; if (waiting) local(); }
    else if (kind === 'fail') { hint.textContent = 'The model didn’t load. Press Ask to try again.'; worker.terminate(); worker = null; }
    else if (a === last) say(id, own.value.trim());
  };
  worker.onerror = () => { hint.textContent = 'This browser can’t run the model. The questions above still work.'; };
};
own.addEventListener('focus', () => stage.dispatchEvent(new Event('ask'))); own.addEventListener('focus', () => online().then((on) => on || start())); $('.own').addEventListener('submit', (e) => { e.preventDefault(); if (matchMedia('(hover: none)').matches) own.blur(); send(); });
