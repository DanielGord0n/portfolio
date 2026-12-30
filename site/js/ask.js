// MCG: my face in pins answers questions out loud. A small model in this browser finds which of my notes answers yours.
import { NOTES } from './notes.js?v=15';
import { SAID, DUNNO } from './said.js?v=15';
const $ = (q) => document.querySelector(q), el = (t, x = '') => Object.assign(document.createElement(t), { textContent: x }), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('.talk'), box = $('.talk .pic'), asked = $('.asked'), reply = $('.reply'), more = $('.onto'), hint = $('.own .note'), own = $('#ask'), quiet = $('.quiet'), picks = [...document.querySelectorAll('.picks button')];

/* The face. It turns towards the pointer, and its mouth follows the sound. */
let w = null;
(async () => {
  if (still) return; document.readyState === 'complete' || await new Promise((r) => addEventListener('load', r)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))); // the still picture first
  const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true'); box.append(cv); const off = () => { cv.remove(); w = null; };
  try { const { wall } = await import('./wall.js?v=15'), api = await wall(cv, { src: '/media/wall/shapes-3.png', solo: true, wide: 1440 / 640, shape: 'avatars', onslow: off }); await api.drawn(); if (!cv.isConnected) return; w = api; cv.classList.add('on'); } catch { return off(); }
  if (matchMedia('(hover: hover)').matches) stage.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); w?.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, { passive: true }); stage.addEventListener('pointerleave', () => w?.leave());
})();

/* Speaking: the recording plays, each word lights up when it's said, and the loudness opens the mouth. With the sound off, it runs on a clock. */
const sound = new Audio(); let turn = 0, muted = false, mouth = 0;
const say = async (id, question) => {
  const me = ++turn, note = NOTES.find((n) => n.id === id), text = note ? note.a : DUNNO, { t, loud } = SAID[note ? id : 'dunno']; sound.pause();
  asked.textContent = question; reply.replaceChildren(...text.split(' ').map((x) => el('span', `${x} `))); more.hidden = false; const a = more.firstElementChild; a.href = note ? note.page : 'mailto:gordondan2@gmail.com'; a.textContent = !note ? 'Email me' : note.id === 'how' ? 'How it works' : note.page === '/mcg' ? 'More below' : note.id === 'mail' ? 'Go to Contact' : `More on the ${note.from} page`; if (note?.page === '/mcg') a.href = '#more';
  const spans = [...reply.children]; sound.src = `/audio/mcg/${note ? id : 'dunno'}-1.mp3`; sound.muted = muted; const heard = await sound.play().then(() => true, () => false); if (me !== turn) return;
  const from = performance.now(), end = loud.length / 25; stage.classList.add('talking');
  const step = () => {
    if (me !== turn) return; const now = heard ? sound.currentTime : (performance.now() - from) / 1000, over = heard ? sound.ended : now > end; spans.forEach((s, i) => s.classList.toggle('said', over || t[i] <= now + .04));
    const k = over ? 0 : +loud[Math.floor(now * 25)] / 9 || 0; mouth += (k - mouth) * .45; w?.set({ mouth: over ? 0 : Math.min(1, mouth * 1.15) }); if (over) { mouth = 0; stage.classList.remove('talking'); } else requestAnimationFrame(step);
  };
  step();
};
picks.forEach((b) => b.addEventListener('click', () => { own.value = ''; say(b.dataset.id, b.textContent); }));
quiet.addEventListener('click', () => { muted = !muted; sound.muted = muted; quiet.textContent = muted ? 'Turn sound on' : 'Turn sound off'; });

/* Your own question. The model loads the first time you click into the box. */
let worker = null, ready = false, waiting = '', last = 0;
const send = () => { const q = own.value.trim(); if (!q) return own.focus(); start(); if (!ready) { waiting = q; return; } waiting = ''; worker.postMessage([++last, q]); };
const start = () => {
  if (worker) return; hint.textContent = 'Loading the model'; worker = new Worker('/js/asker.js?v=15', { type: 'module' });
  worker.onmessage = ({ data: [kind, a, id] }) => {
    if (kind === 'load') hint.textContent = `Loading the model, ${Math.round(a * 100)}%`;
    else if (kind === 'ready') { ready = true; hint.textContent = 'It’s running here. Your question stays in your browser.'; if (waiting) send(); }
    else if (kind === 'fail') { hint.textContent = 'The model didn’t load. Press Ask to try again.'; worker.terminate(); worker = null; }
    else if (a === last) say(id, own.value.trim());
  };
  worker.onerror = () => { hint.textContent = 'This browser can’t run the model. The questions above still work.'; };
};
own.addEventListener('focus', start); $('.own').addEventListener('submit', (e) => { e.preventDefault(); send(); });
