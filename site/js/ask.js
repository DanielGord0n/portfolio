// The home page's opening and the MCG page: a 3D me answers questions out loud. A small model in this browser finds which of my notes answers yours.
import { NOTES } from './notes.js?v=16';
import { SAID, DUNNO } from './said.js?v=16';
const $ = (q) => document.querySelector(q), el = (t, x = '') => Object.assign(document.createElement(t), { textContent: x });
const stage = $('.talk'), box = $('.talk .pic'), home = document.body.classList.contains('home'), asked = $('.asked'), reply = $('.reply'), more = $('.onto'), hint = $('.own .note'), own = $('#ask'), quiet = $('.quiet'), picks = [...document.querySelectorAll('.picks button')];

/* Me. The still picture is there first, and the 3D one takes its place in the same pose. I look at whatever you're pointing at. */
let p = null;
(async () => {
  document.readyState === 'complete' || await new Promise((r) => addEventListener('load', r)); if (navigator.connection?.saveData) return stage.dispatchEvent(new Event('nome'));
  try { const { person } = await import('./person.js?v=16'), q = person(box); await q.ready; p = q; stage.classList.add('live'); stage.dispatchEvent(new CustomEvent('me', { detail: q })); if (!home) q.feel('smile', 2.2); q.canvas.addEventListener('webglcontextlost', () => { p = null; stage.classList.remove('live'); }); } catch { stage.dispatchEvent(new Event('nome')); stage.classList.remove('live'); box.querySelector('canvas')?.remove(); }
})();
stage.addEventListener('pointermove', (e) => p?.look(e.clientX, e.clientY), { passive: true });
const lookAt = (n) => { const r = n.getBoundingClientRect(); p?.look(r.left + r.width / 2, r.top); };
[...picks, own].forEach((n) => n.addEventListener('focus', () => lookAt(n))); own.addEventListener('input', () => lookAt(own));

/* Speaking: the recording plays, the mouth follows its sounds, and each word lights up when it's said. With the sound off, it runs on a clock. */
const alone = new Audio(); let turn = 0, muted = false;
const link = (note) => { const a = more.firstElementChild; more.hidden = false; a.href = !note ? 'mailto:gordondan2@gmail.com' : note.page === '/mcg' && !home ? '#more' : note.page; a.textContent = !note ? 'Email me' : note.id === 'how' ? 'How it works' : note.page === '/mcg' && !home ? 'More below' : note.id === 'mail' ? 'Go to Contact' : `More on the ${note.from} page`; };
const say = async (id, question) => {
  const me = ++turn, note = NOTES.find((n) => n.id === id), key = note ? id : 'dunno', text = note ? note.a : DUNNO, { t, loud } = SAID[key]; alone.pause(); p?.hush();
  asked.textContent = question; reply.replaceChildren(...text.split(' ').map((x) => el('span', `${x} `))); link(note); stage.classList.add('talking', 'asking'); let beat = 0; const pulse = (now) => { const v = +loud[Math.floor(now * 25)] || 0; if (v > 7 && now - beat > .9) { beat = now; stage.dispatchEvent(new Event('beat')); } };
  const top = box.getBoundingClientRect().top; if (top < 0 || reply.getBoundingClientRect().bottom > innerHeight) scrollBy({ top: top - 64 });
  const spans = [...reply.children], light = (now) => { if (me === turn) spans.forEach((s, i) => s.classList.toggle('said', t[i] <= now + .04)); if (me === turn) pulse(now); };
  if (p) await p.say(key, { muted, loud, each: light });
  else { // no 3D here: the words and the recording still work
    alone.src = `/audio/mcg/${key}-1.mp3?v=16`; alone.muted = muted; const heard = await alone.play().then(() => true, () => false), from = performance.now();
    while (me === turn) { const now = heard ? alone.currentTime : (performance.now() - from) / 1000; light(now); if (heard ? alone.ended : now > loud.length / 25) break; await new Promise(requestAnimationFrame); }
  }
  if (me !== turn) return; spans.forEach((s) => s.classList.add('said')); stage.classList.remove('talking');
};
picks.forEach((b) => b.addEventListener('click', () => { own.value = ''; say(b.dataset.id, b.textContent); }));
quiet.addEventListener('click', () => { muted = !muted; alone.muted = muted; if (p) p.sound.muted = muted; quiet.textContent = muted ? 'Turn sound on' : 'Turn sound off'; });

/* Your own question. The model loads the first time you click into the box. */
let worker = null, ready = false, waiting = '', last = 0;
const send = () => { const q = own.value.trim(); if (!q) return own.focus(); start(); p?.feel('think', 8); if (!ready) { waiting = q; return; } waiting = ''; worker.postMessage([++last, q]); };
const start = () => {
  if (worker) return; hint.textContent = 'Loading the model'; worker = new Worker('/js/asker.js?v=16', { type: 'module' });
  worker.onmessage = ({ data: [kind, a, id] }) => {
    if (kind === 'load') hint.textContent = `Loading the model, ${Math.round(a * 100)}%`;
    else if (kind === 'ready') { ready = true; hint.textContent = 'It’s running here. Your question stays in your browser.'; if (waiting) send(); }
    else if (kind === 'fail') { hint.textContent = 'The model didn’t load. Press Ask to try again.'; worker.terminate(); worker = null; }
    else if (a === last) say(id, own.value.trim());
  };
  worker.onerror = () => { hint.textContent = 'This browser can’t run the model. The questions above still work.'; };
};
own.addEventListener('focus', start); $('.own').addEventListener('submit', (e) => { e.preventDefault(); send(); });
